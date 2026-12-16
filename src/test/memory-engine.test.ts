import { describe, it, expect } from "vitest";
import {
  MEMORY,
  dueAt,
  mastered,
  memoryOf,
  memoryStats,
  recall,
  review,
  rowOf,
  strength,
  type Memory,
} from "@/lib/memoryEngine";
import {
  SESSION,
  buildSession,
  evidenceOf,
  feedbackFor,
  gapSentence,
  nextMode,
  withRevisit,
} from "@/lib/sessionBuilder";
import { SEED_DECKS, SEED_EXTRAS, seedSql } from "@/data/vocabSeed";
import { closeAnswer, hkDay, reminderDue } from "@/lib/quest-rules";
const DAY = 86400000;
const T0 = Date.UTC(2026, 11, 14, 4);
const day = (n: number) => hkDay(new Date(T0 + n * DAY));
/** A word practised on `days` (offsets from T0), each time with the same evidence. */
function practise(evidence: "recognition" | "hinted" | "recall" | "use", days: number[]) {
  let m: Memory | null = null;
  for (const d of days) m = review(m, [{ evidence, correct: true }], T0 + d * DAY, day(d));
  return m!;
}
describe("memory engine", () => {
  it("estimates recall as 2^(-elapsed / half-life)", () => {
    expect(recall(0, 1)).toBe(1);
    expect(recall(1, 1)).toBeCloseTo(0.5);
    expect(recall(6, 3)).toBeCloseTo(0.25);
  });
  it("starts a new word at the one-day half-life", () => {
    const m = review(null, [{ evidence: "recognition", correct: true }], T0, day(0));
    expect(m.halfLife).toBe(MEMORY.INITIAL_HALF_LIFE);
    expect(dueAt(m) - T0).toBeCloseTo(DAY);
  });
  it("brings a missed word back sooner than before, and sooner than a right answer would", () => {
    const before = practise("recall", [0, 1, 3]);
    const at = T0 + 6 * DAY;
    const missed = review(before, [{ evidence: "recall", correct: false }], at, day(6));
    const right = review(before, [{ evidence: "recall", correct: true }], at, day(6));
    expect(missed.halfLife).toBeCloseTo(before.halfLife * MEMORY.MISS);
    expect(dueAt(missed) - at).toBeLessThan(dueAt(before) - before.reviewedAt);
    expect(dueAt(missed)).toBeLessThan(dueAt(right));
  });
  it("still brings a word back sooner when the miss is corrected in the same round", () => {
    const before = practise("recall", [0, 1]);
    const m = review(
      before,
      [
        { evidence: "recall", correct: false },
        { evidence: "hinted", correct: true },
      ],
      T0 + 3 * DAY,
      day(3),
    );
    expect(m.halfLife).toBeLessThan(before.halfLife);
    expect(m.lastCorrect).toBe(false);
  });
  it("grows more from unaided recall and use in a sentence than from recognition", () => {
    const base = practise("recognition", [0]);
    const grow = (evidence: "recognition" | "hinted" | "recall" | "use") =>
      review(base, [{ evidence, correct: true }], T0 + DAY, day(1)).halfLife;
    expect(grow("recognition")).toBeCloseTo(MEMORY.GAIN.recognition);
    expect(grow("hinted")).toBe(grow("recognition"));
    expect(grow("recall")).toBeCloseTo(MEMORY.GAIN.recall);
    expect(grow("use")).toBeGreaterThan(grow("recall"));
  });
  it("counts a round once: the strongest evidence, not every answer", () => {
    const base = practise("recognition", [0]);
    const round = review(
      base,
      [
        { evidence: "recognition", correct: true },
        { evidence: "recall", correct: true },
      ],
      T0 + DAY,
      day(1),
    );
    expect(round.halfLife).toBeCloseTo(MEMORY.GAIN.recall);
  });
  it("gives little credit for repeating a word straight away", () => {
    const base = practise("recall", [0]);
    const again = review(base, [{ evidence: "recall", correct: true }], T0 + 60000, day(0));
    expect(again.halfLife).toBeLessThan(base.halfLife * 1.2);
  });
  it("keeps the half-life inside its bounds", () => {
    let m: Memory | null = null;
    for (let i = 0; i < 12; i++)
      m = review(m, [{ evidence: "recall", correct: false }], T0 + i * DAY, day(i));
    expect(m!.halfLife).toBe(MEMORY.MIN_HALF_LIFE);
    let t = T0;
    for (let i = 0; i < 40; i++) {
      t += m!.halfLife * DAY;
      m = review(m, [{ evidence: "use", correct: true }], t, `d${i}`);
    }
    expect(m!.halfLife).toBe(MEMORY.MAX_HALF_LIFE);
  });
  it("never marks a word mastered from recognition or hinted answers alone", () => {
    const days = Array.from({ length: 40 }, (_, i) => i * 3);
    expect(mastered(practise("recognition", days))).toBe(false);
    expect(mastered(practise("hinted", days))).toBe(false);
    expect(strength(practise("recognition", days)).label).not.toBe("Mastered");
  });
  it("marks a word mastered after unaided recall on different days, not twice in one day", () => {
    expect(mastered(practise("recall", [0, 0, 0]))).toBe(false);
    expect(mastered(practise("recall", [0, 2]))).toBe(true);
    const slipped = review(
      practise("recall", [0, 2]),
      [{ evidence: "recall", correct: false }],
      T0 + 5 * DAY,
      day(5),
    );
    expect(mastered(slipped)).toBe(false);
  });
  it("does not let answer speed change the schedule", () => {
    const base = practise("recall", [0]);
    const at = T0 + DAY;
    const fast = review(base, [{ evidence: "recall", correct: true, ms: 900 }], at, day(1));
    const slow = review(base, [{ evidence: "recall", correct: true, ms: 60000 }], at, day(1));
    expect(fast.halfLife).toBe(slow.halfLife);
    expect(fast.strongDays).toBe(slow.strongDays);
  });
  it("shows no invented numbers before there is practice", () => {
    expect(memoryStats([null, null], T0)).toEqual({
      reviewed: 0,
      mastered: null,
      averageSeconds: null,
      recall: [null, null],
    });
    const seen = practise("recognition", [0]);
    const stats = memoryStats([seen, null], T0 + DAY);
    expect(stats.recall).toEqual([50, null]);
    expect(stats.mastered).toBe(0);
    expect(stats.averageSeconds).toBeNull();
  });
  it("averages time only over right, unaided, timed recalls, once there are enough", () => {
    let m: Memory | null = null;
    [2000, 4000].forEach((ms, i) => {
      m = review(m, [{ evidence: "recall", correct: true, ms }], T0 + i * DAY, day(i));
    });
    m = review(m, [{ evidence: "recognition", correct: true, ms: 100000 }], T0 + 2 * DAY, day(2));
    expect(memoryStats([m], T0 + 2 * DAY).averageSeconds).toBeNull();
    m = review(m, [{ evidence: "use", correct: true, ms: 6000 }], T0 + 3 * DAY, day(3));
    expect(memoryStats([m], T0 + 3 * DAY).averageSeconds).toBe(4);
  });
  it("saves and reloads a word's memory without losing anything", () => {
    const m = practise("recall", [0, 2]);
    const row = rowOf(m, hkDay);
    expect(memoryOf(row)).toEqual(m);
    expect(row.due_date >= row.last_reviewed).toBe(true);
    expect(memoryOf({ ...row, half_life: null })).toBeNull();
  });
});
describe("review sessions", () => {
  const now = T0 + 10 * DAY;
  const due = (id: string, halfLife: number, ago: number, extra: Partial<Memory> = {}) => ({
    id,
    memory: { ...practise("recognition", [0]), halfLife, reviewedAt: now - ago * DAY, ...extra },
  });
  it("picks due words first, the lowest estimated recall first", () => {
    const queue = buildSession(
      [due("fresh", 4, 1), due("fading", 2, 4), due("gone", 1, 5), { id: "new", memory: null }],
      now,
    );
    // "fresh" is not due and stays out; the new word is asked first because it is recognition.
    expect(queue.map((q) => q.id)).toEqual(["new", "gone", "fading"]);
    expect(queue.filter((q) => q.mode === "recall").map((q) => q.id)).toEqual(["gone", "fading"]);
  });
  it("adds only a few new words, and only when there is room", () => {
    const fresh = Array.from({ length: 5 }, (_, i) => ({ id: `n${i}`, memory: null }));
    expect(buildSession(fresh, now)).toHaveLength(SESSION.NEW_MAX);
    const many = Array.from({ length: 9 }, (_, i) => due(`d${i}`, 1, 3 + i));
    const full = buildSession([...many, ...fresh], now);
    expect(full).toHaveLength(SESSION.SIZE);
    expect(full.some((q) => q.id.startsWith("n"))).toBe(false);
  });
  it("leaves words that are not due alone unless extra practice is asked for", () => {
    const early = [due("a", 8, 1), due("b", 8, 2)];
    expect(buildSession(early, now)).toEqual([]);
    expect(buildSession(early, now, { extra: true }).map((q) => q.id)).toEqual(["b", "a"]);
  });
  it("moves a word from recognition to recall to use in context", () => {
    expect(nextMode(null)).toBe("recognition");
    const known = practise("recognition", [0]);
    expect(nextMode(known)).toBe("recall");
    expect(nextMode({ ...known, strongDays: 1 })).toBe("use");
    expect(nextMode({ ...known, strongDays: 1, lastCorrect: false })).toBe("recognition");
    const queue = buildSession(
      [due("u", 1, 5, { strongDays: 1 }), due("r", 1, 4), { id: "n", memory: null }],
      now,
    );
    expect(queue.map((q) => q.mode)).toEqual(["recognition", "recall", "use"]);
  });
  it("revisits a missed word once, at the end", () => {
    const queue = [
      { id: "a", mode: "recall" as const },
      { id: "b", mode: "use" as const },
    ];
    const once = withRevisit(queue, 0);
    expect(once).toEqual([...queue, { id: "a", mode: "revisit" }]);
    expect(withRevisit(once, 0)).toEqual(once);
    expect(withRevisit(once, 2)).toEqual(once);
  });
  it("treats choices, hints and second tries as weak evidence", () => {
    expect(evidenceOf("recognition", false)).toBe("recognition");
    expect(evidenceOf("recall", false)).toBe("recall");
    expect(evidenceOf("use", false)).toBe("use");
    expect(evidenceOf("recall", true)).toBe("hinted");
    expect(evidenceOf("use", true)).toBe("hinted");
    expect(evidenceOf("revisit", false)).toBe("hinted");
  });
  it("gives one line of feedback plus a usage tip, and a new sentence for a revisit", () => {
    const w = SEED_DECKS[1]!.words[0]!;
    const taught = {
      word: w.word,
      meaning: w.definition,
      example: w.example,
      cloze: w.clozeSentence,
      usage_tip: w.usageTip,
      collocations: w.collocationTiles,
    };
    const wrong = feedbackFor(taught, "recall", false, false);
    expect(wrong).toHaveLength(2);
    expect(wrong[0]).toContain("receipt");
    expect(wrong[1]).toBe(`Tip: ${w.usageTip}`);
    expect(feedbackFor({ ...taught, usage_tip: null }, "use", true, false)[1]).toContain(
      "keep the receipt",
    );
    expect(gapSentence(taught)).toBe("The cashier forgot to give me a _____ for my bubble tea.");
    expect(gapSentence(taught, true)).toBe("Keep the _____ in case you need to return the shoes.");
  });
  it("offers a second try for a one-letter slip, not for a different word", () => {
    expect(closeAnswer("recipt", "receipt")).toBe(true);
    expect(closeAnswer("reciept", "receipt")).toBe(false);
    expect(closeAnswer("guarantea", "guarantee")).toBe(true);
    expect(closeAnswer("budget", "receipt")).toBe(false);
    expect(closeAnswer("vali", "valid")).toBe(true);
    expect(closeAnswer("adopt", "adapt")).toBe(true);
    expect(closeAnswer("bat", "bit")).toBe(false);
  });
});
describe("review reminder", () => {
  const base = {
    on: true,
    time: "17:00",
    now: "18:30",
    today: "2026-12-14",
    seen: null,
    due: 3,
  };
  it("is off unless the learner turned it on", () => {
    expect(reminderDue({ ...base, on: false })).toBe(false);
    expect(reminderDue(base)).toBe(true);
  });
  it("waits for the chosen local time and needs words that are due", () => {
    expect(reminderDue({ ...base, now: "16:59" })).toBe(false);
    expect(reminderDue({ ...base, now: "17:00" })).toBe(true);
    expect(reminderDue({ ...base, due: 0 })).toBe(false);
  });
  it("shows at most once a day", () => {
    expect(reminderDue({ ...base, seen: "2026-12-14" })).toBe(false);
    expect(reminderDue({ ...base, seen: "2026-12-13" })).toBe(true);
  });
});
describe("vocabulary seed", () => {
  const words = SEED_DECKS.flatMap((d) => d.words);
  it("has three decks of ten-to-twelve distinct words with stable, unique ids", () => {
    expect(SEED_DECKS.map((d) => d.words.length)).toEqual([12, 12, 12]);
    expect(new Set(words.map((w) => w.id)).size).toBe(36);
    expect(new Set(words.map((w) => w.word)).size).toBe(36);
    expect(new Set(SEED_EXTRAS.map((w) => w.id)).size).toBe(SEED_EXTRAS.length);
  });
  it("gives every word a full entry in its intended sense", () => {
    for (const w of words) {
      expect(w.example.toLowerCase()).toContain(w.word);
      expect(w.clozeSentence).toMatch(/_{4}/);
      expect(w.clozeSentence.toLowerCase()).not.toContain(w.word);
      expect(w.synonyms.length).toBeGreaterThan(0);
      expect(w.synonyms).not.toContain(w.word);
      expect(w.antonyms).not.toContain(w.word);
      expect(w.collocationTiles).toHaveLength(3);
      for (const tile of w.collocationTiles) expect(tile).toContain(w.word.slice(0, 5));
      expect(w.usageTip.length).toBeGreaterThan(10);
      expect([1, 2, 3]).toContain(w.difficulty);
      expect(w.gloss).toMatch(/[\u4e00-\u9fff]/);
    }
  });
  it("can be run again without adding or replacing anything", () => {
    const sql = seedSql();
    expect(seedSql()).toBe(sql);
    expect(sql.match(/^INSERT INTO /gm)).toHaveLength(2);
    expect(sql.match(/ON CONFLICT \(id\) DO NOTHING;/g)).toHaveLength(2);
    const updates = sql.split("\n").filter((line) => line.startsWith("UPDATE "));
    expect(updates).toHaveLength(SEED_EXTRAS.length);
    for (const line of updates) expect(line).toMatch(/AND cloze IS NULL;$/);
    expect(sql).not.toMatch(/DELETE|TRUNCATE|DROP/i);
  });
});
