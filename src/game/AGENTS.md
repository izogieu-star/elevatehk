# src/game

- Keep Star Weave's letter wheels in `src/game/sim/weave-bank.ts` (slot words common, bonus words reviewed, no wheel able to spell a themed-chapter word and no slot asking for a Level A unit word) and its levels stepping up per cleared wheel in `weave.ts`; it uses `difficulty.ts` only for runs, because the owner asked for harder wheels as each is passed.
- Take a drag in a 3D game through one unseen sheet with pointer capture and hit-test in the pure rules (`letterAt`), so tracing stays testable and never loses the finger.
- Keep Scroll Mender's passages in `src/game/sim/mend-bank.ts` in its bracket notation, with a `GLOSS` entry for every replacement word and no staircase word among them; its screen is a page of text, not a 3D scene, so `mend.tsx` drives `step` with its own animation-frame loop, and levels move per finished scroll in `mend.ts`.
- Hide a game by adding it to `SHELVED` in `registry.ts`, never by removing it from `GAMES`: screens list `OPEN_GAMES`, while the server keeps accepting every id so saved scores stay valid.
- Keep Beacon Keeper, Sentence Bridge, Cargo Sort and Rhyme Balloons in their pure `sim` modules and shared `english-games.tsx`/`english-scenes.tsx`; word games receive only unlocked staircase words, and Rhyme Balloons receives only opened phonics sets.
- Rhyme Balloons accepts only the exact spoken word from three unique taught-word options; use `gamesForTrack` for game selection and boards so it stays Primary-only.
- Use `GameModel` for normalized CC0 models, with a named animation and optional material colour; keep model-specific success and failure motion in the scene's frame loop.
- Pass a game's number of answer places to `makeQuestion` (`choices`), so a game never shows more words than it can place; Word Gem Runner passes its three lanes.
- Add the learner figure's head in `addHead` (`shared.tsx`) so every scene shows the same person, and keep hop squash-and-stretch in the staircase scene's frame loop.
- Keep the five flat board games (Word Tide, Letter Grab, Word Scale, Root Finder, Twin Words) in their pure `sim` modules with screens in `word-arcade.tsx`; they are pages, not 3D scenes, because the owner asked for the look of reference videos, and each drives `step` with the shared `useTicker`.
- Load `tide-bank.ts` only with a dynamic `import()` from the game screen (or a test): it is a large word book and must stay out of server memory and other pages.
- Give a game `track: "secondary-only"` to keep it off Primary and list it in `HIGH_SCORING` (`registry.ts`) when it scores in hundreds per answer; `scoreCap` is what the server checks, and the database allows the same ceiling.
- Keep authored game banks (`scale-bank.ts`, `roots-bank.ts`) free of staircase headwords, as the tests check, so no game shows a word the learner has not reached.
