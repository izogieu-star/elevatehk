import { describe, expect, it } from "vitest";
import { GAMES, OPEN_GAMES } from "@/game/registry";
import { CAST, STORY_IDS, storyEnding, storyOf } from "@/lib/gameStories";

describe("game stories", () => {
  it("gives every open game a story with all its parts", () => {
    for (const g of OPEN_GAMES) {
      const story = storyOf(g.id);
      expect(story.intro.length).toBeGreaterThan(10);
      expect(story.win.length).toBeGreaterThan(10);
      expect(story.lose.length).toBeGreaterThan(10);
      expect(story.hero.length).toBeGreaterThan(0);
    }
  });
  it("covers exactly the open games, none of the shelved ones", () => {
    const open = OPEN_GAMES.map((g) => g.id).sort().join(",");
    expect([...STORY_IDS].sort().join(",")).toBe(open);
    expect(STORY_IDS.length).toBeLessThanOrEqual(GAMES.length);
  });
  it("names heroes from the cast only", () => {
    for (const id of STORY_IDS) expect(CAST).toContain(storyOf(id).hero);
  });
  it("ends differently when the round is won or lost", () => {
    for (const id of STORY_IDS) {
      expect(storyEnding(id, true)).not.toBe(storyEnding(id, false));
      expect(storyEnding(id, true)).toBe(storyOf(id).win);
      expect(storyEnding(id, false)).toBe(storyOf(id).lose);
    }
  });
});
