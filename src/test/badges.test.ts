import { describe, expect, it } from "vitest";
import { badgesOf, type Badge } from "@/lib/badges";
import { CHAPTERS, chaptersOf } from "@/lib/quest-path";
import { GAME_IDS } from "@/game/registry";
import type { Account } from "@/lib/quest-queries";

// A minimal account stub: badges read steps, scores, attempts and the stats summary.
const score = (game: string) => ({
  game,
  created_at: "",
  id: game,
  score: 0,
  user_id: "u",
});
const profile = (track: "primary" | "secondary") => ({ track }) as Account["profile"];
function account(parts: Partial<Account> = {}): Account {
  return {
    profile: profile("secondary"),
    stats: null,
    reviews: [],
    attempts: [],
    scores: [],
    steps: [],
    progress: [],
    finished: [],
    ...parts,
  } as Account;
}
const byId = (badges: Badge[]) => Object.fromEntries(badges.map((b) => [b.id, b]));

describe("Badges", () => {
  it("starts a new learner with everything locked and readable", () => {
    const badges = byId(badgesOf(account()));
    expect(Object.keys(badges)).toHaveLength(11);
    for (const b of Object.values(badges)) {
      expect(b.earned, b.id).toBe(false);
      expect(b.progress, b.id).not.toBe("");
    }
  });
  it("awards the early personal badges from saved activity", () => {
    const firstStone = byId(badgesOf(account({ steps: [CHAPTERS[0]!.steps[0]!.id] })));
    expect(firstStone["first-stone"]!.earned).toBe(true);
    const gameOn = byId(badgesOf(account({ scores: [score("weave")] })));
    expect(gameOn["game-on"]!.earned).toBe(true);
    expect(gameOn["hall-regular"]!.earned).toBe(false);
    expect(gameOn["hall-regular"]!.progress).toBe("1 of 17 games");
  });
  it("counts a full chapter only when all ten stones are done, in the right track", () => {
    const chapter = chaptersOf("primary")[0]!;
    const partial = account({ profile: profile("primary"), steps: chapter.steps.slice(0, 9).map((s) => s.id) });
    const full = account({ profile: profile("primary"), steps: chapter.steps.map((s) => s.id) });
    for (const a of [partial, full]) {
      const wall = byId(badgesOf(a));
      expect(wall["primary-highlander"]!.earned, a === full ? "full" : "partial").toBe(a === full);
      expect(wall["secondary-highlander"], "other track stays off the wall").toBeUndefined();
    }
  });
  it("keeps a track's badge on its own wall only", () => {
    const wall = byId(badgesOf(account({ profile: profile("primary") })));
    expect(wall["secondary-highlander"]).toBeUndefined();
    expect(wall["primary-highlander"]!.track).toBe("primary");
    expect(badgesOf(account({ profile: profile("secondary") })).map((b) => b.id)).not.toContain(
      "little-climber",
    );
  });
  it("reaches the top only with every chapter of both tracks climbed", () => {
    const all = CHAPTERS.flatMap((c) => c.steps.map((s) => s.id));
    const feather = byId(badgesOf(account({ steps: all })))["feather"]!;
    expect(feather.earned).toBe(true);
    expect(feather.progress).toBe(`${CHAPTERS.length} of ${CHAPTERS.length} chapters`);
  });
  it("keeps the game badge honest with the hall's own list", () => {
    const everyGame = account({ scores: GAME_IDS.map(score) });
    expect(byId(badgesOf(everyGame))["hall-regular"]!.earned).toBe(true);
  });
});
