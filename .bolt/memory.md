# Project memory

## Product intent & audience

- English vocabulary learning app for primary and secondary students in Hong Kong (initial launch audience).
- Two tracks: Primary (6 chapters, phonics, stories, simpler word pool) and Secondary (4 chapters with synonym/antonym/cloze data).
- Core learning loop: "Today" home screen, memory-based spaced review, 8 word games, 3D "Learn" staircase, League (leaderboard), Progress, Writing (one prompt), Settings.
- Signature features: floating spiral 3D staircase with animated climber; guide characters deliver rotating lines in review sessions; generated audio with mute support.
- Gamification: XP (with daily caps), streaks (games alone don't count; one streak-saver per week), 11 badges earned purely from saved account activity (steps, scores, writing attempts, streaks, finished sound/story keys) — no new tables.
- Vocabulary progression modeled on Duolingo-style lesson units/completion/progression (own design); games are Lumosity-like storytelling games, English-only, with an innovative twist.
- Stage roadmap: quiz fairness → units + new words → avatar/staircase → game stories → Primary parity → polish → badges — all ✅. Next stage TBD.

## Brand personality & voice

- Tone mixes "gentle quest" language with plain UI text; Today/review more polished than other screens.
- Characters (Shaz, Jehanne, Aat, Pritty, Kelechi) give the app a friendly "face" — used for XP/streak explanations, game story openers, and milestone moments.
- Badge names use playful quest language: First stone, Peak/Little climber, Sky/Star master, Feather of flight, Word explorer, Showing up, Kindled, Bright mind, Game on, Hall regular, Storyteller.

## Visual design & UX direction

- Realistic Shaz avatar, rock-climbing staircase (walk/jump/idle animations, layered lighting, depth fog, shadows), continuous sky backdrop, seamless screen-to-screen transitions.
- Shadows gated by reduced motion / limited devices; long staircase trips use walk animation, not jump.
- Games hall: illustrated scene-style tiles with story one-liners (Stage 4 cast) above mission text, personal bests, "continue the story" markers.
- Progress badge wall: earned badges gold, locked badges dashed outline + lock icon + progress line ("2 of 3 days"); header shows collected count; wall filtered by learner's track.
- 3D staircase must stay keyboard/d-pad accessible, degrade gracefully; reduced-motion fallbacks preserved.
- Primary track-scoped `html[data-track="primary"]` styles (bigger buttons, warmer colours, larger tiles/text); read-aloud affordances (`SayButton`/`Pronounce`).
- Mobile: rain-game keypad 4-column layout with bigger keys at 320px, autofocus on typed-answer box, larger footer text.

## Decisions, constraints & rationale

- Primary chapters doubled 3→6 with fully fleshed words (Chinese gloss, kid-friendly meaning, HK-set example, cloze, collocations, usage tip, British sound guide, picture).
- Games are track-agnostic (use learner's found words); "gentle" mode on Word Match, Word Gem Runner, Skyward Glide for Primary. Secondary keeps original settings. Pure tested game rules preserved.
- Quiz distractors drawn from learner's unlocked word bank, semantically similar preferred; only taught words can be correct; small early banks mix in prepared extra meanings.
- Chapters split into short units (learn → practice → checkpoint); memory engine untouched underneath.
- Badges are a pure module computed from saved account activity; track filtering (e.g. other track's chapter badge never appears) lives in the badge module, not the screen. Chapter-total pitfall: chapter count is 10, not 13.
- Under-13 parent-approval flow dead-ends (no email sender); manual admin approval is stopgap, transactional email long-term fix.
- Server layer (accounts, XP awards, parent consent) has no automated tests; top engineering priority.
- All-words lookup silently caps at 400 words; raise or paginate before content grows.
- Old deleted games linger in DB, show fallback names on Progress; needs cleanup migration.
- Leaderboard label says it counts stones across every chapter.
- Verification state: 154 tests, typecheck, production build all pass (post-Stage 7 badges).

## Open questions & assumptions

- Is Primary a real near-term launch target? Confirm scope/timeline.
- Personalized difficulty via short placement check (e.g., 5 words) at onboarding?
- Consolidate League into Progress/Games, or keep separate?
- How many writing prompts (proposed: 4–6 rotating weekly)?
- Outstanding: run the seed change so the 36 new words (30 Primary + 6 Secondary) load into the database; no visual verification yet of the 3D scene, badge wall, or gentle games in a phone-sized preview.
- Preview environment reported Supabase connection not configured — screens needing it appear empty; environment setting, not a code issue.