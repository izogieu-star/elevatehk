// The two academy guides who keep a learner company through a lesson or a review.
// Pure TypeScript: who speaks and what they say. Lines are a few words, never a lecture.
export type GuideId = "lyra" | "orion";
export const GUIDES: Record<GuideId, { name: string; role: string; about: string }> = {
  lyra: {
    name: "Lyra",
    role: "Keeper of Nuance",
    about: "Lyra stays with you while you weigh meanings, close words and opposites.",
  },
  orion: {
    name: "Orion",
    role: "Guardian of Clarity",
    about: "Orion stays with you while you spell, recall and use a word from memory.",
  },
};
/** Lyra walks with choosing questions (meanings, pairs); Orion with typed or placed words. */
export function guideFor(ask: string): GuideId {
  return ["meaning", "recognition", "synonym", "antonym", "meet"].includes(ask) ? "lyra" : "orion";
}
/** "noted" is a miss that will not come back, such as a missed opposite in a review. */
export type Moment = "start" | "right" | "wrong" | "noted" | "retry" | "hint";
const LINES: Record<GuideId, Record<Moment, readonly string[]>> = {
  lyra: {
    start: ["I’m right beside you.", "Take your time.", "Listen to the word."],
    right: ["Lovely.", "Exactly so.", "You felt the difference."],
    wrong: ["No rush. It comes back once more.", "That one is tricky. We’ll meet it again."],
    noted: ["Now you know it.", "A new shade learned."],
    retry: ["So close. Look once more."],
    hint: ["Here is a little light."],
  },
  orion: {
    start: ["Steady. You’ve got this.", "Eyes up. One word at a time.", "From memory, now."],
    right: ["Clean strike.", "Sharp recall.", "Clear as day."],
    wrong: ["Shake it off. It comes back once more.", "Even guardians miss. Again later."],
    noted: ["Noted. Onward."],
    retry: ["Nearly. Check the letters."],
    hint: ["A little light for you."],
  },
};
/** What the guide says. `n` is the question number, so lines rotate; `streak` counts rights in a row. */
export function guideLine(guide: GuideId, moment: Moment, n = 0, streak = 0) {
  if (moment === "right" && streak >= 3) return `${streak} in a row!`;
  const lines = LINES[guide][moment];
  return lines[n % lines.length] ?? lines[0]!;
}
/** What the angel says when a stone, a section or a review session is finished. */
export function angelLine(
  kind: "stone" | "replay" | "section" | "review",
  section = 1,
): { title: string; line: string } {
  if (kind === "section")
    return {
      title: `Section ${section} complete!`,
      line: "You climbed every stone. Rise, word-bearer.",
    };
  if (kind === "replay") return { title: "Stronger than last time.", line: "Well kept." };
  if (kind === "review")
    return { title: "Session finished.", line: "Your words are safe with you." };
  return { title: "One stone higher.", line: "Well climbed." };
}
