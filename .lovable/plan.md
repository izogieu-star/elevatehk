# Elevate learning, character and 3D upgrade

## What the audit found

- Chapters already contain ten ordered stones grouped into three gated units. The next stone unlocks only after the previous one, but the lesson player needs a clearer Duolingo-style question flow, visible progress and end-of-lesson review.
- Lessons currently cover meanings, matching, sentence gaps, spelling, synonyms and opposites. They do not yet include dictated spelling, sentence ordering or microphone speaking.
- New words are hidden behind a crystal that must be tapped before the word card appears.
- Lyra and Orion are the lesson guides. Aat, Pritty and Kelechi appear in game dialogue but do not have distinct portraits or expressions.
- Several 3D objects still use simple geometry and flat materials. Quality is mostly selected in advance rather than adapting to measured frame rate.
- Answer feedback exists, but some scene animations do not clearly explain success, mistakes, mission completion or failure.
- Individual controls have animation, but screen-to-screen movement and loading states are not consistent across the app.

## Experience direction

- Keep Elevate’s warm paper, deep ink, teal and restrained gold identity. Primary remains brighter, rounder and more playful; Secondary remains more polished and mature.
- Use detailed, textured models and convincing lighting on capable devices. Automatically reduce pixel ratio, shadows, distant detail and model complexity on weaker devices without changing game rules.
- Keep screens concise. Explanations stay behind information tips; lessons use short instructions, immediate feedback and clear visual progress.
- Never require sound, speech, fast reactions or fine pointer control to make learning progress.

## Stage 1 — Direct word teaching and Duolingo-style lessons

### New-word presentation

- Remove the hidden crystal and its required tap completely.
- Show each new word immediately with its picture where available, English meaning, Chinese gloss, British pronunciation guide, example sentence and speaker controls.
- Let the learner replay the word or sentence at normal or slow speed, request a personalised example, and continue when ready.
- Preserve the rule that words above the learner’s current position stay hidden everywhere else.

### Shared lesson player

- Build one consistent question flow for staircase lessons and review sessions: short introduction, guided practice, increasingly independent questions, then a brief result summary.
- Add a clear question-progress bar, question count, immediate right/wrong feedback, a compact mistake review and a final “next unlocked” moment.
- Keep existing units, checkpoints, chapter order, spaced-review scheduling, XP caps and server-authorised stone completion.
- Mix question types instead of repeating the same action: picture or meaning choice, hear-and-choose, hear-and-spell, sentence gaps, word ordering, typed recall, synonym/opposite and speaking.
- Use only unlocked words as correct answers or distractors. Keep ambiguous meanings out of the choices.

### Difficulty and progression

- Early stones emphasise recognition with pictures, sound and short choices.
- Middle stones add dictated spelling, sentence ordering and context with fewer clues.
- Later stones and checkpoints mix unaided recall, sentence use and previously learned words.
- Primary uses shorter sentences, more picture/audio support and simpler alternatives. Secondary uses richer contexts, closer distractors and more independent production.
- A completed checkpoint visibly unlocks the next unit; a completed chapter offers a summary and the next chapter rather than leaving the learner unsure where to go.
- Preserve the existing memory engine. Choice and speaking questions remain weak evidence; answer time never changes scheduling, mastery or XP.

## Stage 2 — Speaking and innovative English questions

### Speaking questions on both tracks

- Add “Say this word” and short “Say this sentence” questions with a visible microphone button, listening state, transcript preview and retry.
- Request microphone permission only after the learner taps the microphone. Use British English recognition where the browser supports it.
- Compare the recognised transcript with accepted answers on the server before awarding completion. Do not upload or store raw audio in Elevate.
- Show “I didn’t catch that” for uncertain recognition and allow another attempt without a streak or scheduling penalty.
- Always show **Can’t speak now**. It replaces speaking-required questions with listening, typing or choice questions for 15 minutes.
- Persist the 15-minute pause so a refresh or device switch cannot immediately make speaking questions return. Lesson completion, XP, stones and streaks remain available while paused.
- If microphone recognition is unsupported, permission is denied or the learner cannot speak, use the same penalty-free alternative flow.

### Additional question types

- **Listen and spell:** hear an unlocked word and type it, with optional slow replay and a later spelling hint.
- **Build the sentence:** arrange a small set of word tiles into a meaningful sentence based on the word’s reviewed example content.
- **Hear and choose:** select the word, picture or meaning that matches a spoken prompt.
- **Which word fits?:** choose between close contextual options, then hear the completed sentence.
- Add short usage feedback after mistakes and revisit missed core words once near the end, without turning pair or speaking mistakes into extra scheduling penalties.

## Stage 3 — Character cast, avatars and interface polish

### A smaller, consistent cast

- Replace Lyra and Orion with **Shaz** and **Jehanne** throughout lessons, reviews, phonics and stories.
- Shaz is calm, observant and precise, specialising in meaning, context and usage. Jehanne is warm, energetic and encouraging, specialising in recall, spelling and momentum.
- Create cohesive portrait sets with neutral, thinking, pleased and concerned expressions. Their lines stay short and reflect their personalities without repeating instructions already on screen.
- Keep **Aat**, **Pritty** and **Kelechi** as the game cast because each has a defined story role. Give each a distinct portrait, colour motif, expression set and concise personality; do not add more named characters.
- Keep the angel as the celebration mascot, with the younger version on Primary and the existing version on Secondary.
- Use the same character identity in portraits and any 3D scene where that character appears.

### GUI and motion

- Add a shared, subtle screen transition and consistent enter/exit motion for cards, question feedback, dialogs, lesson results and game intros.
- Standardise loading, empty, disabled, error and success states so controls do not jump or unexpectedly change size.
- Tighten visual hierarchy on Today, Learn, Games and Progress: one clear primary action per panel, shorter labels and secondary explanations inside information tips.
- Keep touch targets at least 44px, preserve keyboard operation and provide reduced-motion versions of every transition.
- Scope screen-specific styling so polish on one screen does not alter another.

## Stage 4 — Lifelike 3D with meaningful outcomes

### Visual upgrade and adaptive quality

- Replace close-up procedural stand-ins with validated CC0 textured models where suitable, especially the bird, hero characters, environment props and game-specific objects.
- Add coordinated materials, surface textures, image-based lighting and controlled shadows while preserving Elevate’s palette and readable word labels.
- Create high and low model-detail levels sharing the same silhouettes and gameplay dimensions.
- Start phone-class scenes within a safe budget, then use measured frame time to reduce resolution and detail before frame rate becomes unstable. Increase quality again only after a sustained stable period.
- Preload models and warm materials before revealing each scene. Pool repeated objects and materials to prevent animation hitches.
- Keep 3D colours mirrored in the scene palette and preserve the pure TypeScript simulation/scene split.

### Make animation explain the answer

- **Word Gem Runner:** a correct gem flies into the academy lantern and the runner celebrates; a wrong choice dims the gem and produces a brief recoverable stumble. Finish with the gathered gems visibly lighting the lantern.
- **Skyward Glide:** correct answers produce a strong wingbeat and climb; mistakes cause a readable dip. Success ends with a landing at the nest, while an unfinished flight ends with a gentle cloud landing.
- **Word Match:** correct pairs become solid bridge sections; incorrect pairs wobble and separate. The ending shows whether the character can cross.
- **Star Weave:** valid words illuminate constellations, invalid threads unravel, and the final sky clearly shows either completion or dawn arriving.
- Keep effects brief and non-blocking. Never rely on colour or animation alone; retain text and sound/haptic equivalents under the existing mute setting.

## Stage 5 — Four new 3D English games

Build and review these in sequence. Each appears in Games only when playable, uses the shared mission frame and difficulty rules, saves best score and stage, and supports keyboard as well as touch.

### 1. Beacon Keeper

- Hear an unlocked word and spell it to strengthen a lighthouse beam and guide an approaching ship to safety.
- Correct spelling brightens the beam and turns the ship toward harbour; mistakes flicker the beam and slow the ship without a frightening crash.
- Difficulty grows through word length, less familiar words and closer sound/spelling patterns. Primary receives shorter words and more replays.

### 2. Sentence Bridge

- Arrange jumbled word tiles into a valid sentence to lay planks across a floating gap.
- Correct sentences lock into place and let the character cross; incorrect arrangements wobble and return with a concise grammar or meaning hint.
- Difficulty grows from short Primary sentences to longer Secondary sentences with more words and plausible distractors.

### 3. Cargo Sort

- Steer word crates onto the correct noun, verb or adjective ferry.
- Correct cargo loads visibly and fills the ferry; incorrect cargo bounces back with its meaning and a retry.
- Difficulty grows through less familiar unlocked words, similar-looking choices and a gradually busier harbour, while Primary keeps a gentler pace.

### 4. Rhyme Balloons

- Pop the balloon whose word rhymes with or starts with the same British English sound as the prompt.
- Correct balloons pop into light and lift the scene; incorrect balloons wobble, repeat the sound and remain available for another try.
- Use already taught phonics words and unlocked Primary vocabulary. Add authored rhyme and initial-sound groups rather than guessing rhymes from spelling.
- Make Primary the main audience; a Secondary version can use richer rhyme and sound-discrimination sets without childish wording.

## Stage 6 — Verification and release checks

- Add focused rule tests for question checking, unlock order, difficulty changes, speaking pause expiry, unsupported-microphone fallback, penalty-free skipping, scoring and each new game’s outcome rules.
- Test that no hidden word appears in lesson choices, game prompts or distractors and that retries cannot duplicate XP, stones or game progress.
- Exercise complete lessons and every game outcome at 320px, 390px and desktop widths on both tracks. Check keyboard controls, information tips, mute, reduced motion, loading states and overflow.
- Inspect actual rendered 3D screenshots for model loading, framing, readable labels and distinct success/failure poses. Use the development simulation hooks to reach outcomes quickly.
- Use a test account or remove all practice rows after verification so the owner’s learning records remain unchanged.
- Real microphone recognition, voice quality, touchscreen feel and real-GPU frame rate require a final manual check on physical devices; automated checks will use mocked recognition results and the sandbox renderer.

## Technical details

- Put reusable lesson-question generation and answer checking in pure modules under `src/lib`, shared by Learn and Review. Keep scheduling in `memoryEngine.ts` and session selection in `sessionBuilder.ts`.
- Put each new game’s rules in `src/game/sim`, rendering in `src/game/scene`, and its screen in `src/components/quest/games`. Register it only when playable and add its id to both game-name database checks.
- Add a nullable `profiles.speaking_paused_until` timestamp and a protected server action for the 15-minute pause. Reuse existing `path_progress`, `activity_completions`, `game_scores` and `game_progress`; no separate lesson-progress table is needed.
- Extend protected answer validation for dictated spelling, sentence order and speaking transcripts. Do not trust client-side scoring or completion.
- Use generated portrait artwork through the media workflow. Use only verified CC0 external 3D assets, host them through the asset pipeline and record their sources in the model credits file.
- Add a development-only graphics quality/frame probe for device diagnosis. Keep game scoring independent of graphics quality.
- Continue using semantic CSS tokens, scoped screen classes, lazy-loaded scenes, `data-scene-ready`, existing development game hooks and the shared feedback/mute path.
