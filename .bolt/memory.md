# Project memory

## Product intent & audience

- English vocabulary learning app for primary and secondary students in Hong Kong (initial launch audience).
- Two tracks: Primary (phonics, stories, 3 chapters, simpler word pool) and Secondary (4 chapters with synonym/antonym/cloze data).
- Core learning loop: a "Today" home screen, memory-based spaced review system, 8 word games, a 3D "Learn" staircase, League (leaderboard), Progress, Writing (currently one prompt), and Settings.
- Signature features: floating spiral 3D staircase with animated climber; two guide characters (Lyra and Orion) who deliver rotating lines in review sessions; generated audio (read-aloud, sounds, vibration) with mute support.
- Gamification: XP (with daily caps), streaks (games alone don't count; one streak-saver per week), badges (only 3 exist so far).

## Brand personality & voice

- Tone mixes "gentle quest" language with plain UI text; inconsistent across screens (Today/review are polished, other screens rougher).
- Guide characters give the app a friendly "face" — underused beyond review.

## Visual design & UX direction

- 3D staircase is the signature visual moment; must stay keyboard/d-pad accessible and degrade gracefully on weak devices.
- Today screen sets the quality bar for spacing, tap targets, and copy; other screens (Games hall, League, Progress, Writing, Settings) need a matching polish pass. Games hall is the priority.
- Known mobile issues: some game keys too small at 320px (41px), typed-answer box lacks autofocus, small footer text hard to read on phones.
- Consider "read this to me" affordances on more screens for weaker readers.

## Decisions, constraints & rationale

- Under-13 users require parent approval; no email sender is configured, so the consent flow dead-ends — primary audience effectively can't onboard. Manual admin approval is the proposed stopgap; transactional email is the long-term fix.
- Server layer (accounts, XP awards, parent consent) has no automated tests; flagged as top engineering priority to prevent data bugs/XP farming.
- All-words lookup silently caps at 400 words; raise or paginate before content grows.
- Old deleted games linger in the database and can show fallback names on Progress; needs a cleanup migration.
- League and Progress screens overlap (both show XP/streaks/scores); consider consolidating.
- Streak/XP rules are enforced in code but not explained in-app; kids hit caps with no friendly explanation.
- Leaderboard label "Stones climbed in Section 1" no longer matches what it counts.

## Open questions & assumptions

- Is Primary a real near-term launch target? If so, it needs its own easier game word pool (currently games pull Secondary-level words) and possibly more chapters.
- Should difficulty be personalized via a short placement check (e.g., 5 words) at onboarding, complementing the existing memory engine?
- Consolidate League into Progress/Games, or keep separate?
- How many writing prompts to build (proposed: 4–6 rotating weekly)?