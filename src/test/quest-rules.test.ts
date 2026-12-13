import { describe, it, expect } from "vitest";
import {
  nextReview,
  hkDay,
  learningEligible,
  countWords,
  meaningfulRevision,
  matchesAnswer,
  memoryScore,
  gameReward,
} from "@/lib/quest-rules";
describe("WordQuest learning rules", () => {
  it("brings a wrong word back tomorrow and resets its stage", () => {
    expect(nextReview(false, 3, "2026-12-12", "2026-12-13")).toEqual({
      stage: 0,
      due_date: "2026-12-14",
      last_reviewed: "2026-12-13",
      correct: false,
    });
  });
  it("spaces successful reviews over 1, 3, 7 and 14 days", () => {
    expect([0, 1, 2, 3].map((s) => nextReview(true, s, null, "2026-12-13").due_date)).toEqual([
      "2026-12-14",
      "2026-12-16",
      "2026-12-20",
      "2026-12-27",
    ]);
  });
  it("does not advance several stages from same-day replay", () => {
    expect(nextReview(true, 2, "2026-12-13", "2026-12-13").stage).toBe(2);
  });
  it("uses Hong Kong dates across the UTC midnight boundary", () => {
    expect(hkDay(new Date("2026-12-13T16:01:00Z"))).toBe("2026-12-14");
  });
  it("locks learning until both onboarding and approval are complete", () => {
    expect(learningEligible({ onboarded: true, consent_status: "pending" })).toBe(false);
    expect(learningEligible({ onboarded: false, consent_status: "approved" })).toBe(false);
    expect(learningEligible({ onboarded: true, consent_status: "approved" })).toBe(true);
  });
  it("counts space-separated writing words without counting empty text", () => {
    expect(countWords("   ")).toBe(0);
    expect(countWords("Hello friend,\n here are two suggestions.")).toBe(6);
  });
  it("does not reward an unchanged revision", () => {
    expect(meaningfulRevision("Here is my first idea.", "Here is my first idea.")).toBe(false);
    expect(
      meaningfulRevision("Here is my first idea.", "Try switching your phone off during homework."),
    ).toBe(true);
  });
  it("ignores answer capitalization and outside spaces, but not misspelling", () => {
    expect(matchesAnswer("  Privacy ", "privacy")).toBe(true);
    expect(matchesAnswer("privasy", "privacy")).toBe(false);
  });
  it("caps game XP at ten per day", () => {
    expect(gameReward(0)).toBe(5);
    expect(gameReward(5)).toBe(5);
    expect(gameReward(10)).toBe(0);
    expect(gameReward(15)).toBe(0);
  });
  it("scores recalled items with a maximum of 1000", () => {
    expect(memoryScore(3)).toBe(30);
    expect(memoryScore(200)).toBe(1000);
  });
});
describe("league names, group codes and the writing bonus", () => {
  it("makes up nicknames and group names, so no learner types a name", async () => {
    const { makeNickname, makeGroupName } = await import("@/lib/quest-rules");
    for (let i = 0; i < 50; i++) {
      expect(makeNickname()).toMatch(/^[A-Z][a-z]+ [A-Z][a-z]+ \d{2}$/);
      expect(makeGroupName()).toMatch(/^Team [A-Z][a-z]+ [A-Z][a-z]+$/);
    }
  });
  it("makes six-character group codes without look-alike characters", async () => {
    const { makeGroupCode, cleanGroupCode } = await import("@/lib/quest-rules");
    for (let i = 0; i < 100; i++) expect(makeGroupCode()).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
    expect(cleanGroupCode(" abc-234 ")).toBe("ABC234");
  });
  it("pays 50 XP for the optional writing bonus", async () => {
    const { REWARDS } = await import("@/lib/quest-rules");
    expect(REWARDS.writing).toBe(50);
  });
});
