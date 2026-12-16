# Project memory

## Product intent & audience

- English vocabulary learning app for primary and secondary students in Hong Kong (initial launch audience).
- Two tracks: Primary (phonics, stories, 3 chapters, simpler word pool) and Secondary (4 chapters with synonym/antonym/cloze data).
- Core learning loop: "Today" home screen, memory-based spaced review, 8 word games, 3D "Learn" staircase, League (leaderboard), Progress, Writing (one prompt), Settings.
- Signature features: floating spiral 3D staircase with animated climber; guide characters deliver rotating lines in review sessions; generated audio with mute support.
- Gamification: XP (with daily caps), streaks (games alone don't count; one streak-saver per week), badges (only 3 so far).
- Vocabulary progression modeled on Duolingo-style lesson units/completion/progression (own design); games are Lumosity-like storytelling games, English-only, with an innovative twist.
- Primary section to be built to full parity with Secondary: deeper content, own games, own design pass.

## Brand personality & voice

- Tone mixes "gentle quest" language with plain UI text; inconsistent across screens (Today/review polished, others rougher).
- Characters give the app a friendly "face" — also used for explaining XP/streak rules and milestone moments.

## Visual design & UX direction

- Graphics upgrade underway: realistic Shaz avatar, rock-climbing staircase (better model, walk/jump/idle animations, layered lighting, depth fog, shadows), continuous sky backdrop, seamless screen-to-screen transitions.
- Moving-character game graphics to be upgraded (flapping/banking bird, runner lean/jump/landing dust, glowing gems/lanterns).
- Games hall: illustrated scene-style tiles, story one-liners, personal bests, "continue the story" markers.
- Progress: badge wall with locked/earned states, expandable friendly XP/streak rules card, cleanup of ad-hoc spacing.
- 3D staircase must stay keyboard/d-pad accessible, degrade gracefully on weak devices; reduced-motion fallbacks preserved.
- Known mobile fixes: enlarge game keys at 320px, autofocus typed-answer box, larger footer text.
- Consider "read this to me" affordances for weaker readers.
- Primary design pass: younger mascot variant with more presence, larger tap targets, more pictures, read-aloud affordances, shorter checkpoints.

## Decisions, constraints & rationale

- Story-game characters are **user-named** (names received, see cast section above); new words will be **added to fill out** Duolingo-style units rather than regrouping existing chapter words.
- Quiz fix: distractors drawn from learner's unlocked word bank (not a fixed recycled set); prefer semantically similar distractors; only taught words can be correct answers; small early banks mix in prepared extra meanings; tests cover distractor selection.
- Lesson restructure: chapters split into short units (learn → practice → checkpoint gates next unit); visible unit path in staircase visual language; unit-complete XP/crown celebrations; memory engine untouched underneath.
- Content expansion: Secondary chapters ~16–20 words each, Primary 16+ (Traditional Chinese glosses, examples, sound guides, pictures for Primary).
- Games get story frames: named characters per cast, goal, intro card, journey meter, definite narrative finish; score expressed as story outcome; game rules stay pure tested logic.
- Primary expansion: 2–3 new chapters (Food and festivals — cha chaan teng/dim sum; Around Hong Kong — places/transport; Weather and seasons); Primary-flavoured games — easier word-pool versions plus at least one new gentle Primary game.
- Chapter-completion and milestone badges earned from saved activity; contextual XP/streak rule explanations voiced by Shaz or Jehanne.
- Agreed work order: quiz fairness → units + new words → avatar/staircase → game stories → Primary parity → polish → badges.
- Under-13 users require parent approval; no email sender configured so consent flow dead-ends — primary audience effectively can't onboard. Manual admin approval is the stopgap; transactional email is the long-term fix.
- Server layer (accounts, XP awards, parent consent) has no automated tests; flagged as top engineering priority.
- All-words lookup silently caps at 400 words; raise or paginate before content grows.
- Old deleted games linger in the database and show fallback names on Progress; needs cleanup migration.
- Leaderboard label "Stones climbed in Section 1" no longer matches what it counts (to be fixed).

## Open questions & assumptions

- Is Primary a real near-term launch target? Confirm scope/timeline; Primary needs its own easier game word pool and possibly more chapters.
- Should difficulty be personalized via a short placement check (e.g., 5 words) at onboarding, complementing the memory engine?
- Consolidate League into Progress/Games, or keep separate?
- How many writing prompts to build (proposed: 4–6 rotating weekly)?
- Exactly how Aat, Pritty, Kelechi, and remaining names appear across stories still to be finalized per game.