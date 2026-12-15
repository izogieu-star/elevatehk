// Primary sound quizzes. Pure TypeScript: the sets, the questions and how they are checked.
// The order follows British synthetic phonics teaching: single letter sounds first
// (s a t p i n …), then two-letter consonant sounds, then vowel teams, with every word
// built only from sounds already taught, so a child blends sounds rather than guessing.
export const PHONICS = {
  /** Questions in a round. */
  ROUND: 10,
  /** Choices per question. */
  OPTIONS: 3,
  /** Right answers needed for a set to count as finished. */
  PASS: 7,
} as const;
/** A word split into its sounds: "sh-i-p". The first near word differs in one sound. */
type Entry = readonly [word: string, sounds: string, near: readonly [string, string], picture?: string];
export type SoundSet = {
  id: string;
  title: string;
  /** The letter sounds this set teaches. */
  sounds: readonly string[];
  words: readonly Entry[];
};
export const SOUND_SETS: readonly SoundSet[] = [
  {
    id: "satpin",
    title: "s a t p i n",
    sounds: ["s", "a", "t", "p", "i", "n"],
    words: [
      ["sat", "s-a-t", ["sit", "pat"]],
      ["pin", "p-i-n", ["pan", "tin"], "📌"],
      ["tap", "t-a-p", ["tip", "nap"], "🚰"],
      ["nip", "n-i-p", ["nap", "tip"]],
      ["pat", "p-a-t", ["pit", "sat"]],
      ["tin", "t-i-n", ["tan", "pin"], "🥫"],
      ["sit", "s-i-t", ["sat", "sip"]],
      ["nap", "n-a-p", ["nip", "tap"]],
      ["pan", "p-a-n", ["pin", "tan"], "🍳"],
      ["ant", "a-n-t", ["tan", "pat"], "🐜"],
    ],
  },
  {
    id: "mdgock",
    title: "m d g o c k",
    sounds: ["m", "d", "g", "o", "c", "k"],
    words: [
      ["mad", "m-a-d", ["mat", "dad"]],
      ["dog", "d-o-g", ["dig", "dot"], "🐶"],
      ["cod", "c-o-d", ["cot", "nod"]],
      ["kid", "k-i-d", ["kit", "did"], "🧒"],
      ["map", "m-a-p", ["mop", "cap"], "🗺️"],
      ["got", "g-o-t", ["pot", "dot"]],
      ["dig", "d-i-g", ["dog", "pig"]],
      ["mop", "m-o-p", ["map", "top"], "🧹"],
      ["cot", "c-o-t", ["cat", "pot"]],
      ["cat", "c-a-t", ["cot", "can"], "🐱"],
    ],
  },
  {
    id: "ckeurhbfl",
    title: "ck e u r h b f l",
    sounds: ["ck", "e", "u", "r", "h", "b", "f", "l"],
    words: [
      ["red", "r-e-d", ["rod", "bed"]],
      ["hug", "h-u-g", ["hog", "rug"]],
      ["bed", "b-e-d", ["bad", "fed"], "🛏️"],
      ["fun", "f-u-n", ["fan", "sun"]],
      ["leg", "l-e-g", ["log", "peg"], "🦵"],
      ["hen", "h-e-n", ["pen", "hem"], "🐔"],
      ["bus", "b-u-s", ["but", "bun"], "🚌"],
      ["duck", "d-u-ck", ["deck", "dock"], "🦆"],
      ["sock", "s-o-ck", ["sack", "sick"], "🧦"],
      ["sun", "s-u-n", ["sum", "fun"], "☀️"],
    ],
  },
  {
    id: "jvwxyzqu",
    title: "j v w x y z qu",
    sounds: ["j", "v", "w", "x", "y", "z", "qu"],
    words: [
      ["jam", "j-a-m", ["jab", "ham"]],
      ["van", "v-a-n", ["vet", "fan"], "🚐"],
      ["wet", "w-e-t", ["web", "win"]],
      ["box", "b-o-x", ["fox", "bog"], "📦"],
      ["yes", "y-e-s", ["yet", "yap"]],
      ["zip", "z-i-p", ["zap", "tip"]],
      ["quiz", "qu-i-z", ["quit", "quick"]],
      ["jug", "j-u-g", ["jog", "hug"]],
      ["win", "w-i-n", ["wig", "tin"]],
      ["fox", "f-o-x", ["fix", "box"], "🦊"],
    ],
  },
  {
    id: "shchthng",
    title: "sh ch th ng",
    sounds: ["sh", "ch", "th", "ng"],
    words: [
      ["ship", "sh-i-p", ["chip", "shop"], "🚢"],
      ["chip", "ch-i-p", ["ship", "chop"], "🍟"],
      ["thin", "th-i-n", ["tin", "chin"]],
      ["ring", "r-i-ng", ["rung", "wing"], "💍"],
      ["shop", "sh-o-p", ["ship", "chop"]],
      ["chat", "ch-a-t", ["that", "chap"]],
      ["moth", "m-o-th", ["much", "mop"]],
      ["song", "s-o-ng", ["sing", "long"]],
      ["fish", "f-i-sh", ["fist", "dish"], "🐟"],
      ["much", "m-u-ch", ["mush", "such"]],
    ],
  },
  {
    id: "vowelteams",
    title: "ai ee igh oa oo",
    sounds: ["ai", "ee", "igh", "oa", "oo"],
    words: [
      ["rain", "r-ai-n", ["ran", "run"], "🌧️"],
      ["feet", "f-ee-t", ["fit", "feel"], "🦶"],
      ["night", "n-igh-t", ["net", "light"], "🌃"],
      ["boat", "b-oa-t", ["bat", "boot"], "⛵"],
      ["moon", "m-oo-n", ["man", "moan"], "🌙"],
      ["tail", "t-ai-l", ["tell", "tall"]],
      ["seed", "s-ee-d", ["sad", "seen"]],
      ["light", "l-igh-t", ["lit", "right"], "💡"],
      ["goat", "g-oa-t", ["got", "coat"], "🐐"],
      ["boot", "b-oo-t", ["bat", "boat"], "👢"],
    ],
  },
  {
    id: "arorurowoi",
    title: "ar or ur ow oi",
    sounds: ["ar", "or", "ur", "ow", "oi"],
    words: [
      ["car", "c-ar", ["cat", "far"], "🚗"],
      ["fork", "f-or-k", ["for", "fort"], "🍴"],
      ["burn", "b-ur-n", ["barn", "born"]],
      ["cow", "c-ow", ["how", "car"], "🐮"],
      ["coin", "c-oi-n", ["corn", "con"], "🪙"],
      ["park", "p-ar-k", ["pack", "pork"]],
      ["corn", "c-or-n", ["coin", "cord"], "🌽"],
      ["turn", "t-ur-n", ["torn", "tin"]],
      ["town", "t-ow-n", ["torn", "down"]],
      ["boil", "b-oi-l", ["ball", "bowl"]],
    ],
  },
];
const VOWELS = ["a", "e", "i", "o", "u", "ai", "ee", "igh", "oa", "oo", "ar", "or", "ur", "ow", "oi"];
const CONSONANTS = ["s", "t", "p", "n", "m", "d", "g", "c", "k", "ck", "r", "h", "b", "f", "l", "j", "v", "w", "x", "y", "z", "qu", "sh", "ch", "th", "ng"];
/**
 * hear: listen to the word and pick how it is written.
 * missing: listen, then pick the sound that fills the gap.
 * blend: push the sounds together and pick the picture.
 */
export type SoundKind = "hear" | "missing" | "blend";
export type SoundQuestion = {
  kind: SoundKind;
  word: string;
  /** The word's sounds in order; `gap` marks the one left out in a "missing" question. */
  sounds: string[];
  gap: number | null;
  /** Three choices: words, sounds, or picture words. */
  options: string[];
  answer: string;
  /** Pictures for a blend question, by option. */
  pictures: Record<string, string>;
};
/** Puts the answer in a different place from question to question, without chance. */
function arrange(answer: string, others: readonly string[], n: number) {
  const list = [...others.slice(0, PHONICS.OPTIONS - 1)];
  list.splice(n % PHONICS.OPTIONS, 0, answer);
  return list;
}
/** Sounds that never begin an English word, so they are not offered for a first-sound gap. */
const NEVER_FIRST = ["ck", "ng", "x"];
function distractors(right: string, taught: readonly string[], n: number, first: boolean) {
  const vowel = VOWELS.includes(right);
  const pool = (vowel ? VOWELS : CONSONANTS).filter(
    (s) => s !== right && !(first && NEVER_FIRST.includes(s)),
  );
  // Prefer sounds the child has met, then single letters, before anything else.
  const known = pool.filter((s) => taught.includes(s));
  const from =
    known.length >= 2
      ? known
      : [...known, ...pool.filter((s) => s.length === 1 && !known.includes(s))];
  return [from[n % from.length]!, from[(n + 1 + Math.floor(n / from.length)) % from.length]!].filter(
    (s, i, all) => all.indexOf(s) === i,
  );
}
export function setIndex(id: string) {
  return SOUND_SETS.findIndex((s) => s.id === id);
}
/** Every sound taught up to and including this set. */
export function taughtBy(index: number) {
  return ["a", "i", ...SOUND_SETS.slice(0, index + 1).flatMap((s) => s.sounds)];
}
/** The ten questions of a set. Always the same, so the server can check the answers again. */
export function soundRound(id: string): SoundQuestion[] {
  const index = setIndex(id);
  const set = SOUND_SETS[index];
  if (!set) return [];
  const taught = taughtBy(index);
  const pictured = set.words.filter((w) => w[3]);
  return set.words.slice(0, PHONICS.ROUND).map(([word, split, near, picture], n) => {
    const sounds = split.split("-");
    const kind: SoundKind = picture && n % 3 === 1 ? "blend" : n % 2 === 0 ? "hear" : "missing";
    if (kind === "blend") {
      const others = pictured.filter((w) => w[0] !== word).map((w) => w[0]);
      const picks = [others[n % others.length]!, others[(n + 1) % others.length]!];
      const options = arrange(word, picks, n);
      return {
        kind,
        word,
        sounds,
        gap: null,
        options,
        answer: word,
        pictures: Object.fromEntries(
          options.map((o) => [o, set.words.find((w) => w[0] === o)?.[3] ?? ""]),
        ),
      };
    }
    if (kind === "missing") {
      const gap = n % sounds.length;
      const right = sounds[gap]!;
      let wrong = distractors(right, taught, n, gap === 0);
      if (wrong.length < 2) wrong = distractors(right, [], n + 1, gap === 0);
      return { kind, word, sounds, gap, options: arrange(right, wrong, n), answer: right, pictures: {} };
    }
    return { kind, word, sounds, gap: null, options: arrange(word, near, n), answer: word, pictures: {} };
  });
}
/** How many of a round's answers are right. Answers are in question order. */
export function soundScore(id: string, answers: readonly string[]) {
  return soundRound(id).filter((q, i) => answers[i] === q.answer).length;
}
export function soundPassed(score: number) {
  return score >= PHONICS.PASS;
}
/** A set opens once the set before it is finished; finished sets can always be replayed. */
export function soundOpen(index: number, finished: readonly string[]) {
  if (index < 0 || index >= SOUND_SETS.length) return false;
  return index === 0 || finished.includes(SOUND_SETS[index - 1]!.id);
}
export const soundKey = (id: string) => `phonics:${id}`;
export const storyKey = (id: string) => `story:${id}`;
/** Stories: right answers needed, out of the story's questions, for it to count as read. */
export const STORY_PASS = 2;
export type StoryQuestion = { q: string; options: string[]; answer: number };
export function storyScore(questions: readonly StoryQuestion[], answers: readonly number[]) {
  return questions.filter((q, i) => answers[i] === q.answer).length;
}
/** The glossary key of a tapped word: lower case, without punctuation or a possessive ending. */
export function glossKey(token: string) {
  return token
    .toLowerCase()
    .replace(/[’']s$/, "")
    .replace(/[^a-z-]/g, "");
}
