# Project memory

## Product intent & audience

- English vocabulary learning app for primary and secondary students in Hong Kong (initial launch audience).
- Two tracks: Primary (phonics, stories, 3 chapters, simpler word pool) and Secondary (4 chapters with synonym/antonym/cloze data).
- Core learning loop: "Today" home screen, memory-based spaced review, 8 word games, 3D "Learn" staircase, League (leaderboard), Progress, Writing (one prompt), Settings.
- Signature features: floating spiral 3D staircase with animated climber; two guide characters (Lyra and Orion) who deliver rotating lines in review sessions; generated audio with mute support.
- Gamification: XP (with daily caps), streaks (games alone don't count; one streak-saver per week), badges (only 3 so far).
- Vocabulary progression is explicitly modeled on Duolingo-style lesson units/completion/progression (own design); games are meant to be Lumosity-like storytelling games, English-only, with an innovative twist.

## Brand personality & voice

- Tone mixes "gentle quest" language with plain UI text; inconsistent across screens (Today/review polished, others rougher).
- Guide characters give the app a friendly "face" — now also intended for explaining XP/streak rules and milestone moments.

## Visual design & UX direction

- Graphics upgrade underway: more realistic avatar and rock-climbing staircase (better model, smooth walk/jump/idle animations, layered lighting, depth fog, shadows); seamless screen-to-screen transitions with a continuous sky backdrop.
- Moving-character game graphics to be upgraded (flapping/banking bird, runner lean/jump/landing dust, glowing gems/lanterns).
- Games hall polish: illustrated scene-style tiles, story one-liners, personal bests, "continue the story" markers.
- Progress polish: proper badge wall with locked/earned states, expandable friendly XP/streak rules card, cleanup of ad-hoc spacing.
- 3D staircase must stay keyboard/d-pad accessible and degrade gracefully on weak devices; reduced-motion fallbacks preserved.
- Known mobile fixes: enlarge game keys too small at 320px, autofocus typed-answer box, larger footer text.
- Consider "read this to me" affordances for weaker readers.

## Decisions, constraints & rationale

- Quiz fix: distractors must be drawn from the learner's unlocked word bank (not a fixed recycled set) so answers can't be eliminated by pattern; prefer semantically similar distractors; only taught words can be correct answers; small early banks mix in prepared extra meanings; tests cover distractor selection.
- Lesson restructure: chapters split into short units (learn → practice → checkpoint gates next unit); visible unit path on Learn screen in staircase visual language; unit-complete XP/crown celebrations; memory engine untouched underneath.
- Games get story frames: named character, goal, intro card, journey meter, definite narrative finish (not timer expiry); score expressed as story outcome; game rules stay pure tested logic.
- Chapter-completion and milestone badges to be added, earned from saved activity.
- In-app XP/streak rule explanations to appear contextually (cap-hit note, Progress card), voiced by a guide character.
- Under-13 users require parent approval; no email sender configured so consent flow dead-ends — primary audience effectively can't onboard. Manual admin approval is the stopgap; transactional email is the long-term fix.
- Server layer (accounts, XP awards, parent consent) has no automated tests; flagged as top engineering priority.
- All-words lookup silently caps at 400 words; raise or paginate before content grows.
- Old deleted games linger in the database and show fallback names on Progress; needs cleanup migration.
- Streak/XP rules enforced in code but not explained in-app (being addressed above).
- Leaderboard label "Stones climbed in Section 1" no longer matches what it counts (to be fixed).

## Open questions & assumptions

- Are game story characters invented freely or user-named? (Pending user answer.)
- Should existing chapter words be regrouped into Duolingo-style units, or new words added to fill them? (Pending user answer.)
- Is Primary a real near-term launch target? If so, it needs its own easier game word pool (games currently pull Secondary-level words) and possibly more chapters.
- Should difficulty be personalized via a short placement check (e.g., 5 words) at onboarding, complementing the memory engine?
- Consolidate League into Progress/Games, or keep separate?
- How many writing prompts to build (proposed: 4–6 rotating weekly)?