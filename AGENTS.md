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
- Keep growing learning content in Cloud tables and read one starter set/task at a time to keep server memory bounded.
- Keep AI calls in `quest-ai.server.ts` using the typed Lovable Gateway SDK; the interface calls protected actions and never provides arbitrary prompts or models.
- Keep parent approval tokens hashed and confirmation atomic; delivery must use managed app email only after sender-domain verification.
- Keep design colors in semantic tokens in `src/styles.css`; shared learning presentation lives in `src/components/quest`.
