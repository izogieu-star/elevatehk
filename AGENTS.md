<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.

<!-- LOVABLE:END -->

## WordQuest architecture

- Keep learning screens under the Cloud-authenticated route layout; its account eligibility gate prevents pending learners from rendering learning screens.
- Keep private reads scoped to the authenticated Cloud client; privileged writes must verify learner eligibility before using the generated server-only client.
- Award XP atomically through `award_learning` with unique daily activity keys so retries cannot duplicate rewards.
- Keep learning content in Cloud tables; `getContent` reads the whole word bank in one bounded query (it is small), and `src/data/vocabSeed.ts` is only the reviewed source for seeding, never imported by the app, so its text stays out of server memory.
- Keep AI calls in `quest-ai.server.ts` using the typed Lovable Gateway SDK; the interface calls protected actions and never provides arbitrary prompts or models.
- Keep parent approval tokens hashed and confirmation atomic; delivery must use managed app email only after sender-domain verification.
- Keep design colors in semantic tokens in `src/styles.css`; shared learning presentation lives in `src/components/quest`.
- Keep game and staircase rules in plain TypeScript under `src/game/sim` and `src/lib/quest-path.ts` (no React or three.js) with tests in `src/test`; scenes in `src/game/scene` only draw that state, so rules stay testable without a GPU.
- Load every 3D scene with `React.lazy` from a client-only screen and give its wrapper `data-scene-ready`; scenes read per-frame state from refs and advance through one `step(dt)` callback.
- Mirror 3D colors in `src/game/scene/palette.ts`, since three.js materials cannot read the CSS tokens.
- Route all sound and vibration through `src/lib/feedback.ts` so the single mute switch silences both.
- Record staircase steps in `path_progress` from the server function that completes the activity, never from the browser, so steps cannot be claimed without finishing.
- Development-only check hooks: `?climb=N` on a staircase screen previews N finished steps, and `window.__wq.sim(seconds)` / `window.__wq.state` fast-forward and read the running game.
- List a game in `src/game/registry.ts` only once it is playable; the Games page, the server's accepted game names and the mission/word split all read that list, so no placeholder card can appear.
- Build each mission game (and Word Match) on `useMission` and `MissionLayout` in `src/components/quest/game-frame.tsx` with its screen in `src/components/quest/games`, so clock, pause, result screen and saving behave the same everywhere.
- Use `src/game/sim/difficulty.ts` for in-round difficulty in every mission game, so the step-up and ease-off rule is defined once.
- Save mission rounds as activity kind `mission` (word games stay `game`): `learning_stats` counts every kind except `game` toward the streak, and `award_learning` caps both kinds together per day.
- Define chapters and their stones only in `CHAPTERS` (`src/lib/quest-path.ts`); every chapter has `PATH_LENGTH` stones so one staircase scene fits all, a stone names its kind and its slice of the chapter's word set, and the server accepts a stone only when `canPlay` allows it, so order and replays are enforced in one place.
- Show or use only words from `foundWords(words, steps)` anywhere in the interface (lists, quiz choices, word games), so words above the learner stay hidden.
- Award a stone through `finishStep`: `vocabulary` the first time, `review` on a replay, keyed by stone id.
- Keep writing off every chapter's stones; it is a bonus and must never gate climbing or the streak.
- Leaderboards read only through the `leaderboard` database function, which returns nicknames and scores and checks group membership; nicknames, group names and group codes are generated in `quest-rules.ts`, never typed by learners.
- Create, join and leave groups only through the server functions after the eligibility check; the tables have read-only policies.
- Update `game_progress` only through `record_game_progress` from `saveGame`, and only when the round's score row was newly inserted, so retries cannot count a mission twice.
- `window.__wq.solve()` (development only) plays one right move in a mission game for browser checks.
- Keep scheduling maths in `src/lib/memoryEngine.ts` and session selection in `src/lib/sessionBuilder.ts` (pure; numbers in `MEMORY` and `SESSION`); answer time is display-only and must never change scheduling, mastery or XP.
- Write `word_reviews` only through `remember()` in `quest.functions.ts`, once per finished round per word, so answers are never counted twice; choices, hints, retries and word games are weak evidence.
- Read the clock for due words and reminders in an effect on the learner's device, never during server rendering.
- Seed words by adding them to `vocabSeed.ts` and running `seedSql()` output as a data change; ids are stable and existing rows are never replaced.
- Scope a screen's visual refinements under that screen's own class (`.home-columns`, `.review-stage`, `.mission-rain`) instead of editing shared classes, so a polish pass never changes screens outside it.
- Keep mission backdrops unlit and flat (basic materials, instanced shapes) and add no extra lights, so decoration never costs frame rate on phones.

- Keep the Elevate mascot and compact emblem in `elevate-mascot.tsx`; reuse them for branding without replacing game characters or changing learning rules.
- Keep synonym/opposite question rules in `src/lib/wordPairs.ts` and check answers with `rightAnswer`/`pairMatches` on both device and server; pair answers never reach `remember()`, so they cannot move a word's schedule.
- Keep who the guides are and what they say in `src/lib/guides.ts` (pure, lines of a few words) and draw them only through `Guide`/`AngelCheer` in `src/components/quest/guide.tsx`, so every round and finish screen stays consistent.
- Put explanatory copy behind `InfoTip` (`src/components/quest/info-tip.tsx`) instead of on the page, so screens stay light and tips behave the same on tap and hover.
- Add a new game id to the `game_scores` and `game_progress` name checks when listing it in the registry, or its scores cannot save.
