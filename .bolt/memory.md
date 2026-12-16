# Project memory

## Product intent & audience

- English vocabulary learning app for primary and secondary students in Hong Kong (initial launch audience).
- Two tracks: Primary (6 chapters after Stage 5, phonics, stories, simpler word pool) and Secondary (4 chapters with synonym/antonym/cloze data).
- Core learning loop: "Today" home screen, memory-based spaced review, 8 word games, 3D "Learn" staircase, League (leaderboard), Progress, Writing (one prompt), Settings.
- Signature features: floating spiral 3D staircase with animated climber; guide characters deliver rotating lines in review sessions; generated audio with mute support.
- Gamification: XP (with daily caps), streaks (games alone don't count; one streak-saver per week), badges (only 3 so far).
- Vocabulary progression modeled on Duolingo-style lesson units/completion/progression (own design); games are Lumosity-like storytelling games, English-only, with an innovative twist.
- Work order: quiz fairness ✅ → units + new words ✅ → avatar/staircase ✅ → game stories ✅ (Stage 4 closed) → Primary parity ✅ (Stage 5 closed) → polish → badges. Next stage: polish, then badges.

## Brand personality & voice

- Tone mixes "gentle quest" language with plain UI text; Today/review more polished than other screens.
- Characters (Shaz, Jehanne, etc.) give the app a friendly "face" — used for explaining XP/streak rules and milestone moments.

## Visual design & UX direction

- Realistic Shaz avatar, rock-climbing staircase (walk/jump/idle animations, layered lighting, depth fog, shadows), continuous sky backdrop, seamless screen-to-screen transitions.
- Shadows gated by reduced motion / limited devices (fallback to flat fast lighting); long staircase trips use walk animation, not jump.
- Moving-character game graphics upgrade still planned (bird flap/bank, runner lean/jump/dust, glowing gems/lanterns).
- Games hall: illustrated scene-style tiles, story one-liners, personal bests, "continue the story" markers.
- Progress: badge wall with locked/earned states, expandable XP/streak rules card.
- 3D staircase must stay keyboard/d-pad accessible, degrade gracefully; reduced-motion fallbacks preserved.
- Primary design pass: track-scoped `html[data-track="primary"]` styles (bigger buttons, warmer colours, larger answer tiles/story text) — extended to games screens in Stage 5. Read-aloud affordances exist (`SayButton`/`Pronounce`).
- Known mobile fixes: enlarge game keys at 320px, autofocus typed-answer box, larger footer text.

## Decisions, constraints & rationale

- Stage 5 done: three new Primary chapters, 10 fully fleshed words each (Chinese gloss, kid-friendly meaning, HK-set example, cloze, collocations, usage tip, British sound guide, picture) — Food and festivals, Around Hong Kong, Weather and seasons. Primary doubled 3→6 chapters.
- Games are track-agnostic (use learner's found words); added "gentle" mode on Word Match, Word Gem Runner, Skyward Glide for Primary track — fewer tiles, slower runner, wider spacing, slower-sinking longer flight, half wrong-answer penalty. Secondary keeps original settings. Rules kept pure + tested.
- Story cast in code: each open game opens with a story card (Aat/lantern gems, Pritty/tired bird, Kelechi/pair-bridge & scrolls); result screens have distinct win/near-miss lines; "hero's journey" meter on mission games; shelved games get no story.
- Cast names are user-named; new words added to fill out units rather than regrouping existing chapter words.
- Quiz distractors drawn from learner's unlocked word bank, semantically similar preferred, only taught words can be correct; small early banks mix in prepared extra meanings.
- Chapters split into short units (learn → practice → checkpoint); memory engine untouched underneath.
- Games keep pure tested logic; story framing is presentation layer with tests.
- Under-13 parent-approval flow dead-ends (no email sender); manual admin approval is stopgap, transactional email long-term fix.
- Server layer (accounts, XP awards, parent consent) has no automated tests; top engineering priority.
- All-words lookup silently caps at 400 words; raise or paginate before content grows.
- Old deleted games linger in DB, show fallback names on Progress; needs cleanup migration.
- Leaderboard label "Stones climbed in Section 1" no longer matches what it counts.
- Verification state: 148 tests, typecheck, production build all pass (post-Stage 5).

## Open questions & assumptions

- Is Primary a real near-term launch target? Confirm scope/timeline.
- Personalized difficulty via short placement check (e.g., 5 words) at onboarding, complementing the memory engine?
- Consolidate League into Progress/Games, or keep separate?
- How many writing prompts (proposed: 4–6 rotating weekly)?
- Outstanding: Lovable must run the seed change so the new words (30 Primary + 6 Secondary) load into the database; no visual verification of 3D scene or new Primary content yet — check staircase and a game in a phone-sized preview.