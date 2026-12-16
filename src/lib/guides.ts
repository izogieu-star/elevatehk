// Shaz and Jehanne keep a learner company. Pure data: a few words, never a lecture.
export type GuideId = "shaz" | "jehanne";
export const GUIDES: Record<GuideId, { name: string; role: string; about: string }> = {
  shaz: {
    name: "Shaz",
    role: "Guide to Meaning",
    about: "Calm and precise, Shaz notices nuance and explains how a word really works.",
  },
  jehanne: {
    name: "Jehanne",
    role: "Guide to Confidence",
    about: "Warm and energetic, Jehanne champions every recall, spelling and small step forward.",
  },
};
/** Shaz handles meaning and listening; Jehanne handles production, spelling and momentum. */
export function guideFor(ask: string): GuideId {
  return ["meaning", "recognition", "synonym", "antonym", "meet", "listen"].includes(ask)
    ? "shaz"
    : "jehanne";
}
/** "noted" is a miss that will not come back, such as a missed opposite in a review. */
export type Moment = "start" | "right" | "wrong" | "noted" | "retry" | "hint";
const LINES: Record<GuideId, Record<Moment, readonly string[]>> = {
  shaz: {
    start: ["Look at the meaning.", "Notice the small difference.", "Listen first."],
    right: ["Precisely.", "That meaning fits.", "You saw the nuance."],
    wrong: ["Pause. Compare the meanings.", "A useful clue for next time."],
    noted: ["A useful distinction.", "Meaning noted. Continue."],
    retry: ["Nearly. Check the sense."],
    hint: ["A clue, not the answer."],
  },
  jehanne: {
    start: ["You can do this.", "One bright step now.", "Trust your memory."],
    right: ["Brilliant!", "That’s your momentum!", "You did it!"],
    wrong: ["Good try. Once more later.", "A stumble, not a stop."],
    noted: ["Noted. Keep shining."],
    retry: ["So close! Try the letters."],
    hint: ["A little boost for you."],
  },
};
export function guideLine(guide: GuideId, moment: Moment, n = 0, streak = 0) {
  if (moment === "right" && streak >= 3) return `${streak} in a row!`;
  const lines = LINES[guide][moment];
  return lines[n % lines.length] ?? lines[0]!;
}
export function angelLine(
  kind: "stone" | "replay" | "section" | "review",
  section = 1,
): { title: string; line: string } {
  if (kind === "section")
    return { title: `Section ${section} complete!`, line: "Every stone is yours. Onward, word-bearer." };
  if (kind === "replay") return { title: "Stronger than last time.", line: "Well kept." };
  if (kind === "review") return { title: "Session finished.", line: "Your words are safe with you." };
  return { title: "One stone higher.", line: "Well climbed." };
}
