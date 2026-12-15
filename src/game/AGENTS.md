# src/game

- Keep Star Weave's letter wheels in `src/game/sim/weave-bank.ts` (slot words common, bonus words reviewed, no wheel able to spell a staircase word) and its levels stepping up per cleared wheel in `weave.ts`; it uses `difficulty.ts` only for runs, because the owner asked for harder wheels as each is passed.
- Take a drag in a 3D game through one unseen sheet with pointer capture and hit-test in the pure rules (`letterAt`), so tracing stays testable and never loses the finger.
- Keep Scroll Mender's passages in `src/game/sim/mend-bank.ts` in its bracket notation, with a `GLOSS` entry for every replacement word and no staircase word among them; its screen is a page of text, not a 3D scene, so `mend.tsx` drives `step` with its own animation-frame loop, and levels move per finished scroll in `mend.ts`.
- Hide a game by adding it to `SHELVED` in `registry.ts`, never by removing it from `GAMES`: screens list `OPEN_GAMES`, while the server keeps accepting every id so saved scores stay valid.
