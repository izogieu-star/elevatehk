# Mission games: a wider 3D games hall

## Goal
Grow Games from two word games into a small hall of short 3D missions that exercise different skills: quick maths, attention, speed, colour and flexibility, pattern reasoning, memory and vocabulary. Every game is a little story with a task to finish, in the same floating-sky world as Word Gem Runner and Skyward Glide. Your screenshots are used as a guide to the range of skills only; every name, story, look and rule set below is WordQuest's own.

## What every game shares
- A mission with a visible goal that fills as you play, and two gentle endings: mission complete, or a kind "nearly there, try again".
- 60 to 90 seconds, pause anytime, playable by tap, on-screen buttons and keyboard.
- Difficulty that rises with a run of right answers and eases after mistakes.
- The existing chimes, vibration, confetti and mute switch.
- Same reward rule as now: 5 XP per game, at most 10 game XP a day, and games alone do not keep a streak.
- No claims about intelligence, grades or brain performance.

## Round 1: four new games

### 1. Rain Garden (quick maths)
Story: a dry rooftop garden above the clouds is waiting for rain.
Play: raindrops fall, each carrying a sum (add, subtract, multiply, divide). Type or tap the answer to burst the drop into soft rain over the garden. Each solved drop grows the plants; a drop that lands unsolved cracks one of three clay pots. A rare golden drop clears every drop on screen.
Mission: bring the whole garden into bloom before the third pot cracks.

### 2. Tram Junction (attention and speed, crash prevention)
Story: evening rush on a tiny sky-island tram line, and the signals have failed.
Play: toy trams approach a crossing from four directions. Tap a tram to hold it at its stop, tap again to release, so no two meet in the middle. More trams and faster ones arrive as you go.
Mission: bring 20 passengers home safely. A near miss costs one of three "bumps"; nothing ever crashes violently, trams just bump and stop.

### 3. Lantern Bridge (colour and flexibility)
Story: a festival bridge is dark, and its lanterns must be hung on the right ropes.
Play: each lantern shows a colour word written in a different colour, for example the word "RED" in blue. A sign says HANG BY WORD or HANG BY COLOUR, and flips without warning. Send the lantern to the matching rope.
Mission: light every arch of the bridge so the parade can cross. Lanterns also carry a small shape per colour, so the game does not depend on colour vision alone.

### 4. Star Stones (pattern recognition and reasoning)
Story: a traveller is stuck at a gap in a bridge of floating stones.
Play: the stones show a sequence of numbers or shapes with one missing (counting patterns, doubling, alternating, rotating shapes). Pick the stone that completes it from three choices, and the traveller hops across.
Mission: reach the far island. Aptitude-test style, with patterns that get subtler as you go.

## Round 2 (after you have tried round 1)
- Firefly Trail (memory): fireflies light lanterns in an order; repeat it to lead a lost fox home through the dusk, the trail growing one light longer each time.
- Beacon Keeper (spelling and vocabulary): letter tiles drift around a lighthouse; tap them in order to spell the word for the meaning shown. Each word lights one floor and guides a boat into harbour.
- Cargo Sort (vocabulary and speed): crates carrying words arrive on a dock; send each to the right hold (for example, noun or verb, or matches the meaning or does not). This one needs extra word details added to the lesson content first.

## Games screen
The Games page becomes a hall grouped by skill, each card showing its mission in one line:
```text
Words      Word Gem Runner · Skyward Glide
Maths      Rain Garden
Attention  Tram Junction
Flexibility Lantern Bridge
Reasoning  Star Stones
```
The home screen keeps a short "Play a mission" row showing two games, rotating daily.

## Build order
1. Shared game frame (intro, clock, pause, mission meter, ending, score saving) pulled out of the current games screen so new games plug in.
2. Rain Garden, then Star Stones (both answer-driven, closest to what exists).
3. Lantern Bridge, then Tram Junction (new real-time rules).
4. Games hall layout and home row.
5. Checks: rule tests for each game, then each game played start to finish on desktop and phone sizes.

## Technical details
- Rules for each game go in plain TypeScript under `src/game/sim` (`rain.ts`, `tram.ts`, `lantern.ts`, `stones.ts`), with seeded generators for sums and patterns and one test per rule in `src/test`: for example a solved drop grows the garden, three cracked pots end the round, the lantern rule flip changes the right rope, two trams in the crossing count a bump, each pattern has exactly one correct stone.
- Scenes in `src/game/scene`, loaded with `React.lazy`, reading state from refs through one `step(dt)`, with `data-scene-ready`; colours mirrored in `palette.ts`. Built from simple shapes plus the existing cloud and stone pieces; CC0 models only where they add charm (trams, lanterns).
- `src/routes/_authenticated/games.tsx` is split: a shared frame in `src/components/quest/game-frame.tsx` and one file per game, selected by the existing `?game=` search value.
- `saveGame` currently accepts only `runner` and `glide`; extend its accepted names to the four new games, and widen the allowed game names on the saved scores table in a migration. Reward keys stay one per game per day through `award_learning`, so the 10 XP daily cap holds.
- New sound cues (drop burst, lantern hang, tram bell) added through `src/lib/feedback.ts` so mute covers them.
- Progress page labels updated for the new game names.

## Optional ideas
- Personal best per game shown on each card.
- A weekly "mission board" that suggests one game from each skill.
- Vocabulary inside the maths and reasoning games (number words, shape names) to keep English practice in every mission.
