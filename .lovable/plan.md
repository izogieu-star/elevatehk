# 3D mission game library for Secondary: Phase 1

## Goal
Add a library of story-driven 3D mission games for Secondary learners, following your add-on brief. This plan builds Phase 1 only (Cargo Crane, Parcel Packing, Chameleon Crossing) and then stops for your review. Word Gem Runner, Skyward Glide and everything else in the app stay as they are.

## Rules every mission game follows
- A mission a student can say in one sentence, shown before play and on the result screen.
- A right answer visibly changes the 3D world; a wrong answer costs something in the world (time, a wobble, a retry), never just a red cross.
- Touch first (tap, drag, swipe), with a keyboard option.
- Secondary difficulty: four choices where choices exist, larger numbers, tighter timing, rule twists. Within a round, three right in a row steps difficulty up and two wrong in a row eases it off.
- Colour is never the only cue: every colour has a word, shape, pattern or icon twin.
- 60 to 90 seconds per round, pause anytime, existing chimes, vibration, confetti and mute.
- Original names, stories and rules; presented as fun challenges with no claims about intelligence, cognitive ability or health.
- A game card appears on the Games page only when that game is playable.

## Phase 1 games

### 1. Cargo Crane (quick maths, speed, accuracy)
Mission: load every container before the tide takes the ship.
A ship sits at the quay with empty container slots, each showing a problem: mixed operations, two-step sums, simple percentages. Four answer crates drift past on the water. Tap the right crate and the crane swings round, grabs it and lowers it onto the ship. A wrong crate slips from the hook, splashes into the harbour and takes seconds off the tide timer. A tide gauge on the quay wall rises as time runs out. Ending: ship sails fully loaded, or sails part-loaded with a count of what made it aboard.
Keyboard: 1 to 4 pick a crate.

### 2. Parcel Packing (spatial reasoning, mental rotation)
Mission: pack the drone's crate so it can lift off.
A crate layer has a gap. Three candidate blocks sit beside it (L, T, S and step shapes, some mirror-image decoys). Pick a block, drag to turn it in 3D, and drop it in. A correct fit clicks in and the finished layer stacks onto the drone; a wrong block or wrong turn bounces out and uses up one of the limited moves for that layer. Higher difficulty brings tighter fits, mirror decoys and fewer moves. Ending: the drone lifts off when all layers are packed, or stays grounded with the layers packed so far.
Keyboard: 1 to 3 choose a block, arrow keys turn it, Enter places it.

### 3. Chameleon Crossing (colours, attention, flexibility)
Mission: get the chameleon across the river.
Four lily pads float ahead of the chameleon. A rule sign at the top reads MATCH THE INK, with a target such as BLUE; each pad shows a colour word printed in ink that may not match. Tap the right pad and the chameleon hops, the pad bobs, and the chameleon's skin changes to that pad. A wrong pad sinks under it, it scrambles back and loses time. Mid-round the sign flips to MATCH THE WORD, and at higher difficulty it flips more often. Every ink colour has its own pattern (stripes, dots, zigzag, checks) shown on the pad and on the rule sign, so no question depends on colour alone. Ending: far bank reached, or a rest on a pad midstream.
Keyboard: 1 to 4 pick a pad.

## Saving, progress and goals
- Each game saves your best score and mission progress (missions completed and the highest stage reached), shown on its card and still there after closing and reopening the app.
- Change to an earlier rule, as your brief asks: finishing a mission game will now count toward the daily goal minutes and keep the streak. Today, games do not keep a streak. Game XP stays at 5 per game with at most 10 a day, since the brief does not change it.
- Words practised and the one-line recap (words practised, best streak, one word to review) belong to the vocabulary games: Dim Sum Rush, Bubble Tea Blitz and Sign Fixer in later phases. Phase 1 games have no words, so their result screen shows mission result, score, best score and best run of right answers. The saving for practised words is built when the first vocabulary game is.
- Secondary only: the app is Secondary-only today, so every approved learner sees these games. The library is tagged Secondary so a future Primary track would not show it.

## Games page
Five cards: Word Gem Runner, Skyward Glide, Cargo Crane, Parcel Packing, Chameleon Crossing. Each shows its one-sentence mission, skill tags and your best score. Nothing else is listed.

## Build order
1. Shared mission frame: intro, clock, pause, mission meter, result screen, score and progress saving, and the step-up/ease-off difficulty rule.
2. Cargo Crane.
3. Chameleon Crossing.
4. Parcel Packing (the hardest of the three: 3D dragging and fit checking).
5. Games page cards with best scores; goal and streak change.
6. Checks against your acceptance tests, then stop for review.

## Checks before handing over
- Each game started, played to its result screen and replayed at phone size, with screenshots showing the world reacting to right and wrong answers.
- Best score and mission progress still shown after a reload.
- Every colour cue confirmed to have a pattern and word twin.
- Games page lists exactly the five playable games.
- Rule tests, one per rule: crane answers are always exactly one correct crate out of four; a wrong crate costs time; the ship sails when the tide ends; exactly one candidate block fits each gap and the decoys never do; the move limit ends a layer; the chameleon rule flip changes which pad is right; three right steps difficulty up and two wrong eases it; a finished mission keeps the streak.

## Roadmap after Phase 1 (not built until you ask)
- Phase 2: Lighthouse Watch, Star Chart, Dim Sum Rush.
- Phase 3: Newsroom Deadline, Dai Pai Dong Portions, Neon Sign Repair.
- Phase 4: Harbour Count, Bubble Tea Blitz, Lucky Draw Stall, Sign Fixer, Ferry Lost & Found.
- Phase 5: Night Market Dispatch, Tram Depot, Rooftop Rescue.
Your brief already covers what my earlier draft proposed: Star Chart replaces my pattern game, Chameleon Crossing my colour game, Tram Depot my tram idea. Two of mine are not covered and are offered as optional additions for a later phase: Rain Garden (falling raindrops carrying sums that water a rooftop garden, from your earlier raindrop idea) and Beacon Keeper (spell the word for a meaning to light a lighthouse floor by floor, using the shared word bank).

## Technical details
- Rules in plain TypeScript under `src/game/sim`: `difficulty.ts` (shared step-up/ease-off), `crane.ts`, `packing.ts`, `chameleon.ts`, all driven by the existing seeded generator, with tests in `src/test`. Packing represents blocks as small sets of unit cubes and checks fit by comparing rotated cube sets, so "exactly one fits" is provable in tests.
- Scenes in `src/game/scene`, lazy-loaded, reading refs through one `step(dt)`, with `data-scene-ready`; colours and patterns mirrored in `palette.ts`. Built from simple shapes with canvas-drawn labels and patterns; CC0 models only where they add charm.
- `src/routes/_authenticated/games.tsx` is split: shared frame in `src/components/quest/game-frame.tsx`, one screen file per game, a small game registry (id, title, mission line, skills, track) that drives the cards, selected by the existing `?game=` value.
- Database migration:
  - The saved-scores table currently allows only `memory`, `number`, `runner`, `glide`; widen it to include `crane`, `packing`, `chameleon`.
  - New private table `game_progress` (user, game, best_score, missions_completed, stage), readable only by its eligible owner, written only by the server.
  - `learning_stats` currently ignores game rows for the streak and activity counts; change it so a completed mission game row counts for the streak. `award_learning` keeps the 10 XP daily game cap and records round minutes.
- `saveGame` currently accepts only `runner` and `glide`; extend it to the new games, take the mission outcome and stage, update `game_progress` after checking learner eligibility, and return best score. `getAccount` returns progress for the cards.
- New sound cues (crane clunk, splash, hop, click-in) routed through `src/lib/feedback.ts`.
- Dev check hook `window.__wq` extended to the new games.
