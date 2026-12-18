// Root Finder's word roots, easiest level first. Each root has a one-word meaning, three example
// words with a short clue each, and one word to build from its parts (the root is the part in
// capitals). All original writing, British spelling.
// One root per line: level|root|meaning|word: clue; word: clue; word: clue|parts|meaning of the built word
const TABLE = `
1|port|carry|portable: easy to carry about; porter: a person who carries bags; airport: where planes carry people in and out|trans+PORT|to carry people or goods from place to place
1|aud|hear|audio: sound that you can hear; audience: the people who listen to a show; audible: loud enough to be heard|AUD+ible|loud enough to be heard
1|vis|see|vision: the power to see; visor: a shade that helps you see in bright sun; visible: able to be seen|in+VIS+ible|not able to be seen
1|bio|life|biology: the study of living things; biography: the story of a person's life; antibiotic: a medicine that kills living germs|BIO+logy|the study of living things
1|tele|far|telephone: carries voices from far away; telescope: makes far things look near; television: shows pictures sent from far away|TELE+scope|a tube that makes far things look near
2|struct|build|construct: to build something; instructor: someone who builds up your skills; destruction: the tearing down of what was built|con+STRUCT+ion|the work of building
2|scrib|write|scribble: to write quickly and untidily; describe: to say or write what something is like; inscribe: to write words on stone or metal|de+SCRIB+e|to say or write what something is like
2|dict|say|dictate: to say words for someone to write; dictionary: a book of what words say and mean; contradict: to say the opposite|pre+DICT|to say what will happen before it does
2|aqua|water|aquarium: a glass tank of water for fish; aquatic: living in water; aqueduct: a channel that carries water|AQUA+rium|a glass tank of water for fish
2|therm|heat|thermometer: measures how hot something is; thermal: made to keep heat in; thermostat: keeps a room at the same heat|THERM+al|made to keep heat in
3|rupt|break|rupture: to break or burst open; erupt: to break out suddenly, as a volcano does; bankrupt: broken by debts that cannot be paid|inter+RUPT|to break into what someone is saying
3|spect|look|inspect: to look at something closely; spectator: a person who looks on at an event; spectacle: a sight worth looking at|in+SPECT+or|a person whose job is to look closely
3|ject|throw|eject: to throw someone or something out; inject: to push medicine in through a needle; dejected: thrown down in spirits|re+JECT|to throw back an offer or idea
3|chron|time|chronic: lasting a long time; chronicle: a record of events in order of time; chronology: the order in which things happened|syn+CHRON+ise|to make things happen at the same time
3|geo|earth|geography: the study of the earth's lands and peoples; geology: the study of the earth's rocks; geothermal: using heat from inside the earth|GEO+logy|the study of the earth's rocks
4|bene|good|benefactor: someone who does good by giving; benevolent: kind and wishing others good; beneficial: doing good|BENE+volent|kind and wishing others good
4|mal|bad|malfunction: to work badly; malice: the wish to do something bad to others; malnutrition: bad health from too little food|MAL+function|to work badly
4|cred|believe|incredible: too strange to believe; credible: easy to believe; credentials: papers that make people believe in your skills|in+CRED+ible|too strange to believe
4|loc|place|locate: to find the place of something; relocate: to move to a new place; dislocate: to push a bone out of its place|re+LOC+ate|to move to a new place
4|path|feeling|sympathy: sharing the feeling of someone's sadness; antipathy: a strong feeling against someone; apathy: having no feeling or interest|sym+PATH+y|sharing the feeling of someone's sadness
5|voc|voice|vocal: using the voice; vocalist: a singer, who performs with the voice; vociferous: loud and forceful in voice|VOC+al|using the voice
5|phon|sound|phonics: teaching reading by the sounds of letters; symphony: a long work of sound for an orchestra; microphone: makes a small sound louder|sym+PHON+y|a long work of sound for an orchestra
5|grat|thanks|grateful: full of thanks; gratitude: the feeling of thanks; ingrate: a person who shows no thanks|GRAT+itude|the feeling of thanks
5|luc|light|lucid: clear, as if lit up; translucent: letting some light through; elucidate: to throw light on a puzzle|trans+LUC+ent|letting some light through
5|omni|all|omnivore: an animal that eats all kinds of food; omnipotent: having all power; omniscient: knowing all things|OMNI+vore|an animal that eats all kinds of food
`;
export type RootExample = { word: string; clue: string };
export type Root = {
  root: string;
  level: number;
  meaning: string;
  examples: readonly RootExample[];
  /** The built word's parts, in order, and which of them is the root. */
  parts: readonly string[];
  gap: number;
  built: string;
  builtMeaning: string;
};
export const ROOT_BANK: readonly Root[] = TABLE.trim()
  .split("\n")
  .map((line) => {
    const [level = "1", root = "", meaning = "", examples = "", build = "", builtMeaning = ""] =
      line.split("|");
    const raw = build.split("+");
    return {
      root,
      level: Number(level),
      meaning,
      examples: examples.split("; ").map((e) => {
        const at = e.indexOf(": ");
        return { word: e.slice(0, at), clue: e.slice(at + 2) };
      }),
      parts: raw.map((p) => p.toLowerCase()),
      gap: raw.findIndex((p) => p === p.toUpperCase()),
      built: raw.join("").toLowerCase(),
      builtMeaning,
    };
  });
