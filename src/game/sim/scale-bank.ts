// Word Scale sets, easiest level first. Each set names what is being measured and gives three
// words from least to most, each with a short meaning. All original writing, British spelling.
// One set per line: level|how …|word: meaning|word: meaning|word: meaning
const TABLE = `
1|how big|tiny: very small indeed|large: more than usual in size|gigantic: so big it is hard to believe
1|how hot|cool: slightly cold|warm: pleasantly hot|scorching: so hot it almost burns
1|how happy|content: quietly satisfied|cheerful: bright and happy|overjoyed: filled with great happiness
1|how fast you move|stroll: to walk slowly for pleasure|jog: to run at a gentle pace|sprint: to run as fast as you can
1|how wet|damp: slightly wet|soggy: wet and soft all through|drenched: soaked with water
1|how loud|whisper: to speak very quietly|chat: to talk in a normal, friendly voice|bellow: to shout in a deep, loud voice
2|how angry|annoyed: a little angry|cross: clearly angry|furious: wildly angry
2|how scared|uneasy: a little worried|afraid: feeling fear|terrified: filled with extreme fear
2|how tired|sleepy: ready for a nap|weary: tired after long effort|exhausted: with no energy left at all
2|how hungry|peckish: wanting a small snack|hungry: wanting a meal|starving: desperate for food
2|how good|decent: good enough|excellent: very good|superb: of the very highest quality
2|how often|rarely: almost never|often: many times|constantly: all the time without a break
3|how sure|doubtful: not expecting it to be true|hopeful: thinking it may well be true|certain: having no doubt at all
3|how bright|dim: giving little light|bright: giving plenty of light|dazzling: so bright it hurts the eyes
3|how much you like it|tolerate: to put up with something|enjoy: to get pleasure from something|adore: to love something deeply
3|how clean|grubby: rather dirty|tidy: neat and in order|spotless: perfectly clean
3|how old|recent: from a short time ago|elderly: well past middle age|ancient: from thousands of years ago
3|how hard to do|simple: easy to do|tricky: needing care and thought|gruelling: so hard it wears you out
4|how surprised|puzzled: unsure what to make of it|amazed: very surprised|astounded: so surprised you can hardly speak
4|how bad|mediocre: only average, nothing special|shoddy: badly made or done|dreadful: extremely bad
4|how much rain|drizzle: light rain in fine drops|shower: a short fall of rain|downpour: a sudden, very heavy fall of rain
4|how strongly you ask|suggest: to offer an idea gently|urge: to push someone hard to act|insist: to say something must be done
4|how sad|gloomy: quietly low in spirits|sorrowful: full of sadness|heartbroken: crushed by grief
4|how crowded|deserted: with nobody there|bustling: full of busy people|teeming: packed so tightly it seems to move
5|how strongly you dislike it|disapprove: to think something is not right|resent: to feel bitter about something|loathe: to hate something intensely
5|how brave|timid: easily frightened|plucky: showing courage in a small way|fearless: afraid of nothing
5|how talkative|reserved: slow to speak about yourself|chatty: fond of friendly talk|garrulous: talking far too much
5|how important|trivial: hardly mattering at all|notable: worth paying attention to|crucial: so important that everything depends on it
5|how thin|slender: gracefully thin|skinny: very thin|emaciated: dangerously thin from hunger or illness
5|how likely|improbable: not likely to happen|plausible: reasonable enough to believe|unavoidable: sure to happen whatever is done
`;
export type ScaleWord = { word: string; meaning: string };
export type ScaleSet = { id: string; level: number; by: string; words: readonly ScaleWord[] };
export const SCALE_SETS: readonly ScaleSet[] = TABLE.trim()
  .split("\n")
  .map((line, i) => {
    const [level = "1", by = "", ...words] = line.split("|");
    return {
      id: `scale-${i}`,
      level: Number(level),
      by,
      words: words.map((w) => {
        const at = w.indexOf(": ");
        return { word: w.slice(0, at), meaning: w.slice(at + 2) };
      }),
    };
  });
