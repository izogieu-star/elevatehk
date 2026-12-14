# src/game

- Keep Star Weave's letter wheels in `src/game/sim/weave-bank.ts` (slot words common, bonus words reviewed, no wheel able to spell a staircase word) and its levels stepping up per cleared wheel in `weave.ts`; it uses `difficulty.ts` only for runs, because the owner asked for harder wheels as each is passed.
- Take a drag in a 3D game through one unseen sheet with pointer capture and hit-test in the pure rules (`letterAt`), so tracing stays testable and never loses the finger.
