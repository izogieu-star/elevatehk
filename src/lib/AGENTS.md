# src/lib

- Give every chapter a `track` in `CHAPTERS` and list or count chapters through `chaptersOf`/`sectionOf`; screens pass the learner's track to `foundWords`, so Primary and Secondary words never mix on a screen.
- Change a learner's track only through `setTrack` (or `setChapter`, which follows the chapter's track); `savePreferences` sets it once at sign-up, so track and chapter cannot disagree.
- Decide parent approval with `needsParent(age)` only; every under-13 age band stays locked until approval, on either track.
- Keep sound guides British: `ipa` and `say` (loud part in capitals) live on each word row, sourced from `src/data/primarySeed.ts` and loaded with `soundSql()` as a data change.
- Read text aloud only through `speak`/`SayButton`/`Pronounce` (en-GB voice, obeys the mute switch, reads a gap as "blank"); never reveal a recognition answer through audio, except when listening or dictation is the question's explicit purpose.
- Keep listening, dictation, sentence-order and speaking question construction in `lessonQuestions.ts`; speaking pauses last 15 minutes, are saved on the learner's profile, and replace speaking with listening rather than blocking progress or XP.
- Keep Shaz and Jehanne in `guides.ts` and the game cast in `gameStories.ts`; portraits come from `cast.tsx`/`guide.tsx`, so names, personalities and artwork stay consistent.
- Keep sound quizzes in `phonics.ts` (pure, fixed questions so the server re-checks them): sets follow the British synthetic phonics order and every word uses only sounds already taught.
- Keep stories in the Cloud `stories` table (text, glossary and questions), never in code; finishing a sound set or story goes through `finishExtra`, which writes one first-time `vocabulary` row per key and `review` rows for replays, and that first row is what opens the next set.
