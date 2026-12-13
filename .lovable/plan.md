# WordQuest HK: Secondary-first MVP

## Goal and agreed scope

Create a mobile-first English learning app for Hong Kong secondary students aged 12–18, with an English interface and useful Traditional Chinese vocabulary glosses. Launch Secondary first; add Primary only after validating demand.

Under-13 learners require parent email approval. They may access account setup and the approval-status screen, but learning, games and AI feedback stay locked until approval.

The current home is the template placeholder. Lovable Cloud is available but not enabled. No app-email sender domain is configured. This plan proposes the first working release rather than changes to an existing learning app.

## Product improvements included for approval

- Make **Today’s Quest** the main daily entry: vocabulary, due-word review and a short writing step, with a game as an optional extra.
- Begin with prepared, reviewed vocabulary and a fixed writing prompt. AI personalizes examples and coaches writing, rather than generating the entire curriculum.
- Writing feedback gives one strength, up to three concrete improvements and a revision action. It never supplies a complete answer or claims to be an official HKDSE assessment.
- Reward completed learning, not repeated taps or endless easy-game replay. Use personal progress and supportive streak messages, without rankings.
- Keep the first release small enough to test the whole loop before adding topics and levels.

## First-release experience

### 1. Accounts and onboarding

Email/password and Google sign-up/sign-in, sign-out and complete password recovery. Keep email confirmation separate from parent approval; Google sign-in does not bypass approval.

Collect only an age band (12, 13–15, 16–18), up to six interests and a daily goal of 10, 15 or 20 minutes. Do not require a full birth date, real name or school. Store preferences and learning progress in the account. No track picker or Primary previews in this release.

For age 12, request a parent email and show a plain-language explanation of what approval covers. Send a single-use, expiring approval link. Opening the link shows a consent page; an explicit confirmation approves the account, so email scanners cannot approve it merely by visiting. Include expired-link, declined, resend and delivery-failure states. Email possession is not proof of guardianship; explain this limitation and seek local privacy review before a public child-user launch.

### 2. Home and navigation

Use a distinctive teen-friendly direction: warm paper backgrounds, deep ink text, teal learning accents and restrained amber rewards. Large readable type, subtle original quest motifs and no childish mascot or borrowed brand identity.

Bottom navigation: Today, Learn, Games and Progress. Today shows the next lesson, due reviews, daily goal and streak. Settings are reachable from the profile control. Support small phone screens and desktop layouts, with visible focus states and reduced-motion support.

### 3. Vocabulary learning and review

Launch one technology-themed set of approximately 12–15 words with Traditional Chinese glosses and prepared example sentences. Learn mode shows the word, meaning and example; AI may supply a safe interest-matched example, with the prepared example available if AI is unavailable.

Provide meaning-match, fill-the-blank and spelling quiz modes. Save word-level results and schedule wrong answers sooner than correct answers. Show a manageable due-review list, feedback after each answer and a round summary.

Suggested starter scheduling: wrong answers return in the current round and are due next day; successful reviews advance through 1, 3, 7 and 14 days. Repeated same-day practice must not advance several intervals. These rules are proposals approved with the plan, not claims of a validated learning method.

### 4. Writing practice

Launch one original HKDSE-style email/situation task requiring 100–200 words, with a word counter and account-saved draft. Explain the target before submission and preserve work when feedback fails.

Structured AI feedback covers grammar, vocabulary range and structure in encouraging English. Limit feedback to a strength and three prioritized improvements, with short local examples rather than a replacement essay. Offer revision and compare the two attempts without claiming an official exam mark.

Treat student text as untrusted content, ignore instructions embedded in it, refuse unsafe/off-topic requests and discourage personal information. Send only task context, relevant preferences and the submitted text to AI—not account or parent contact details. Show clear progress and recoverable failure states; do not pretend a prepared response is personalized AI feedback.

### 5. Two original games

Memory Grid and Number Span, each approximately 60–90 seconds. Include instructions, accessible controls, start/restart and results. Save scores and award limited completion XP. Call them fun mental exercises; make no claims about intelligence, grades or brain performance.

Defer Speed Match and Shape Spin.

### 6. Progress and motivation

Save activity history, XP, streaks, earned starter badges and one weekly personal challenge. Use Hong Kong calendar dates for daily goals, streaks and weekly boundaries.

Suggested reward rules: vocabulary completion 20 XP, due-review completion 10 XP, writing submission with feedback 30 XP, meaningful revision 15 XP and game completion 5 XP. Learning rewards apply once per eligible activity per day; game XP is capped at 10 daily. Retries of the same completion never duplicate rewards.

Suggested streak rule: complete at least one learning activity to count a day; games alone do not maintain it. One streak-saver per week covers one missed day without counting it as study time. Keep minutes, XP and streak eligibility separate and explain these rules in the app.

## Build order

1. Enable Lovable Cloud, prepare account-owned storage and establish the teen visual system and navigation.
2. Build sign-up, confirmation, recovery and onboarding; implement parent consent and server-enforced access checks before exposing child learning.
3. Build the complete vocabulary learn/quiz/review loop with saved results.
4. Add the writing prompt, draft saving, safe structured AI feedback and revision comparison.
5. Add Memory Grid and Number Span with saved results.
6. Connect Today’s Quest, XP, streaks, badges, personal challenge and progress summaries.
7. Exercise real account, approval and learning flows, check phones and desktop, and fix failures before adding content.

## Technical details

- Keep the existing TanStack Start, React and Tailwind setup. Use Lovable Cloud for account data and persisted learning state, not browser storage.
- Account profile holds age band, interests and goal. Private consent records hold parent contact, approval status, policy version and timestamps; separate them from any potentially shared profile data. No roles or public profiles are needed for this MVP.
- Keep content sets, words, tasks, review state, writing drafts/attempts, activity completions and game scores in appropriately scoped Cloud tables. Use a minimal reward ledger with unique completion identifiers for atomic, duplicate-safe XP; derive summaries where practical. Avoid creating email queues or delivery infrastructure tables.
- Enable email/password auth when implementing it, retain email confirmation, use supported Google sign-in, and create the public password-reset page. Auto-create private profiles on account creation with owner-only access.
- Every protected server operation validates both the session and consent eligibility. Use row-level policies as additional protection, with parent contact and consent tokens inaccessible to ordinary client reads. Learning gates must not rely solely on hidden navigation.
- Parent confirmation uses a narrowly scoped public handler that verifies a hashed, single-use token and its expiry. Store no raw approval tokens, avoid private-data responses, and require explicit confirmation before consuming a token. Use an authorized server-side mechanism rather than exposing privileged credentials.
- Use Lovable managed app emails for parent requests, after configuring and verifying a domain the owner owns. Authentication emails do not need this domain. Do not promise parent email delivery before configuration works.
- Use `@lovable.dev/ai-gateway` server-side, discover workspace availability and generate supported types before implementation; select the workspace-resolved default text model. Stream generation through the writing interface, validate the final structured feedback and save it against the attempt. No arbitrary external AI proxy or open chat.
- Cache/save personalized examples per relevant word and interest choice, and reuse feedback for the same saved attempt instead of generating on render or repeated taps. Preserve input on failure and avoid blind replay of ambiguous AI outcomes.

## Validation and launch criteria

- Confirm sign-up, email verification, Google sign-in, sign-out, password recovery and saved onboarding across sessions.
- A 12-year-old remains blocked through both sign-in methods until parent approval; direct URLs and direct protected requests cannot bypass it. Test expired, reused and declined links and explicit confirmation after a link visit.
- A learner cannot read or alter another learner’s drafts, progress or consent information. Parent contact never appears in AI requests or public responses.
- Exercise all three quiz modes and test scheduling, including wrong-answer priority and same-day interval protection.
- Complete a writing feedback/revision flow and test unsafe text, prompt injection, saved drafts and unavailable AI.
- Exercise both games and test scoring, reward limits, duplicate completions, Hong Kong day boundaries and the streak-saver.
- Check phone layouts, keyboard navigation, text contrast, motion preferences and error/loading states. Add focused tests for the rules above and run the relevant project tests plus the latest build checks.
- Measure lesson completion, due-word recall, return visits and writing revision use with privacy-minimal aggregate activity data, not recordings of children’s text or sessions. Treat the pilot as learning validation, not proof of exam improvement.

## Dependencies and release boundaries

Parent emails need an owned, verified sender domain; this is a launch dependency, and under-13 access must not be weakened if it is pending. Local privacy review, final parent-facing policy text and educational review of starter content remain public-launch requirements. AI and Cloud usage can incur running costs; review them during the pilot without adding payments.

Defer Primary learning and track switching, teacher/class/school management, cross-school leaderboards, payments, full HKDSE papers, native apps, open-ended chat, pronunciation scoring and large generated content libraries.

## Optional ideas after validation

Add a short placement check and adjustable difficulty, more topic sets, new writing formats and the other games. Introduce Primary only after the Secondary loop shows useful engagement and learning signals.