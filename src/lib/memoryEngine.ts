// The memory engine: a simple half-life estimate of how well each word is remembered.
// Pure maths, no storage. Every time is in days unless a name says otherwise.
//
//   estimated recall  p = 2 ^ (-elapsed / halfLife)
//
// A word's half-life grows when it is recalled, grows most when it is recalled without help
// or used in a new sentence, and shrinks after a miss. Answer speed never changes it.
export const MEMORY = {
  /** Half-life given to a word the first time it is practised. */
  INITIAL_HALF_LIFE: 1,
  MIN_HALF_LIFE: 0.25,
  MAX_HALF_LIFE: 180,
  /** A miss multiplies the half-life by this. */
  MISS: 0.5,
  /** How much a correct answer can multiply the half-life, by the kind of evidence. */
  GAIN: { recognition: 1.15, hinted: 1.15, recall: 2, use: 2.3 },
  /** A word is due once its estimated recall falls to this. */
  DUE_RECALL: 0.5,
  /** A review done long before a word is due still earns at least this share of the gain. */
  EARLY_SHARE: 0.1,
  /** Different days with unaided recall needed before a word counts as mastered. */
  MASTERY_DAYS: 2,
  /** Timed unaided recalls needed before an average time is shown. */
  MIN_TIMED: 3,
  /** Times outside this range (milliseconds) are ignored as slips or breaks. */
  TIME_RANGE: [400, 120000],
} as const;
const DAY_MS = 86400000;
/**
 * What an answer shows. Choosing from options ("recognition") and answering after a hint
 * ("hinted") are weak evidence; typing the word unaided ("recall") and using it in a new
 * sentence ("use") are strong.
 */
export type Evidence = keyof typeof MEMORY.GAIN;
export type Answer = { evidence: Evidence; correct: boolean; ms?: number | undefined };
export type Memory = {
  halfLife: number;
  /** When the word was last practised, in milliseconds since 1970. */
  reviewedAt: number;
  /** Different days on which the word was recalled without help. */
  strongDays: number;
  lastStrongDay: string | null;
  /** Total time and count of correct unaided recalls. Shown to the learner, never scored. */
  recallMs: number;
  recallCount: number;
  attempts: number;
  misses: number;
  lastCorrect: boolean;
};
export const isStrong = (e: Evidence) => e === "recall" || e === "use";
const clampHalfLife = (h: number) =>
  Math.min(MEMORY.MAX_HALF_LIFE, Math.max(MEMORY.MIN_HALF_LIFE, h));
/** Estimated chance of recalling a word `elapsed` days after it was last practised. */
export function recall(elapsed: number, halfLife: number) {
  return Math.pow(2, -Math.max(0, elapsed) / halfLife);
}
export function recallNow(m: Memory, now: number) {
  return recall((now - m.reviewedAt) / DAY_MS, m.halfLife);
}
/** When the word's estimated recall reaches the due level, in milliseconds since 1970. */
export function dueAt(m: Memory) {
  return m.reviewedAt + m.halfLife * Math.log2(1 / MEMORY.DUE_RECALL) * DAY_MS;
}
export function isDue(m: Memory, now: number) {
  return now >= dueAt(m);
}
/**
 * Updates a word after one round of practice. `answers` are all the answers the word got in
 * that round, counted once: any miss shortens the half-life, otherwise the strongest evidence
 * lengthens it. Practising a word again before it is due earns only a small share of the gain.
 */
export function review(
  prev: Memory | null,
  answers: readonly Answer[],
  now: number,
  day: string,
): Memory {
  const base: Memory = prev ?? {
    halfLife: MEMORY.INITIAL_HALF_LIFE,
    reviewedAt: now,
    strongDays: 0,
    lastStrongDay: null,
    recallMs: 0,
    recallCount: 0,
    attempts: 0,
    misses: 0,
    lastCorrect: true,
  };
  if (!answers.length) return base;
  const missed = answers.some((a) => !a.correct);
  const next: Memory = {
    ...base,
    reviewedAt: now,
    attempts: base.attempts + answers.length,
    misses: base.misses + answers.filter((a) => !a.correct).length,
    lastCorrect: !missed,
  };
  for (const a of answers) {
    const [low, high] = MEMORY.TIME_RANGE;
    if (!a.correct || !isStrong(a.evidence) || a.ms === undefined) continue;
    if (a.ms < low || a.ms > high) continue;
    next.recallMs += Math.round(a.ms);
    next.recallCount++;
  }
  if (missed) {
    next.halfLife = clampHalfLife(base.halfLife * MEMORY.MISS);
    next.strongDays = Math.max(0, base.strongDays - 1);
    return next;
  }
  const best = answers.reduce(
    (top, a) => (MEMORY.GAIN[a.evidence] > MEMORY.GAIN[top] ? a.evidence : top),
    answers[0]!.evidence,
  );
  if (prev) {
    const forgotten = 1 - recallNow(prev, now);
    const share = Math.min(1, Math.max(MEMORY.EARLY_SHARE, forgotten / (1 - MEMORY.DUE_RECALL)));
    next.halfLife = clampHalfLife(prev.halfLife * (1 + (MEMORY.GAIN[best] - 1) * share));
  }
  if (isStrong(best) && base.lastStrongDay !== day) {
    next.strongDays = base.strongDays + 1;
    next.lastStrongDay = day;
  }
  return next;
}
/** Mastered means recalled without help on several different days. Recognition never gets there. */
export function mastered(m: Memory | null) {
  return !!m && m.lastCorrect && m.strongDays >= MEMORY.MASTERY_DAYS;
}
/** A four-level strength label for the word collection. */
export function strength(m: Memory | null) {
  if (!m) return { level: 0, label: "Not reviewed" } as const;
  if (!m.lastCorrect) return { level: 1, label: "Shaky" } as const;
  if (mastered(m)) return { level: 4, label: "Mastered" } as const;
  if (m.halfLife >= 3) return { level: 3, label: "Strong" } as const;
  return { level: 2, label: "Growing" } as const;
}
/**
 * The numbers shown in Memory Stats. Anything there is not enough practice to work out is
 * null, so the screen can say so instead of showing a made-up value.
 */
export function memoryStats(memories: readonly (Memory | null)[], now: number) {
  const known = memories.filter((m): m is Memory => m !== null);
  const timed = known.reduce((n, m) => n + m.recallCount, 0);
  const ms = known.reduce((n, m) => n + m.recallMs, 0);
  return {
    reviewed: known.length,
    mastered: known.length ? known.filter(mastered).length : null,
    averageSeconds: timed >= MEMORY.MIN_TIMED ? Math.round(ms / timed / 100) / 10 : null,
    recall: memories.map((m) => (m ? Math.round(recallNow(m, now) * 100) : null)),
  };
}
/** The saved columns the engine reads and writes. */
export type ReviewRow = {
  half_life: number | null;
  reviewed_at: string | null;
  strong_days: number;
  last_strong_day: string | null;
  recall_ms: number;
  recall_count: number;
  attempts: number;
  misses: number;
  correct: boolean;
};
export function memoryOf(row: ReviewRow | null | undefined): Memory | null {
  if (!row || row.half_life === null || row.reviewed_at === null) return null;
  const reviewedAt = Date.parse(row.reviewed_at);
  if (!Number.isFinite(reviewedAt) || !(row.half_life > 0)) return null;
  return {
    halfLife: clampHalfLife(row.half_life),
    reviewedAt,
    strongDays: row.strong_days,
    lastStrongDay: row.last_strong_day,
    recallMs: row.recall_ms,
    recallCount: row.recall_count,
    attempts: row.attempts,
    misses: row.misses,
    lastCorrect: row.correct,
  };
}
/** The columns to save. `dayOf` turns a time into the learner's calendar day. */
export function rowOf(m: Memory, dayOf: (date: Date) => string) {
  const h = m.halfLife;
  return {
    half_life: h,
    reviewed_at: new Date(m.reviewedAt).toISOString(),
    strong_days: m.strongDays,
    last_strong_day: m.lastStrongDay,
    recall_ms: m.recallMs,
    recall_count: m.recallCount,
    attempts: m.attempts,
    misses: m.misses,
    correct: m.lastCorrect,
    // Kept in step for the older summary columns.
    stage: h < 1 ? 0 : h < 3 ? 1 : h < 7 ? 2 : h < 14 ? 3 : 4,
    due_date: dayOf(new Date(dueAt(m))),
    last_reviewed: dayOf(new Date(m.reviewedAt)),
  };
}
