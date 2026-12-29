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

## Project rules

- Public pages load data in route loaders through server functions in `src/lib/catalog.functions.ts` and read it with `Route.useLoaderData()`; there is no SSR query hydration. Why: avoids hydration refetches.
- Signed-in buyer data goes through `requireSupabaseAuth` server functions in `src/lib/account.functions.ts`, called from components only when a session exists. Why: SSR loaders carry no user token.
- Admin pages (`src/routes/admin.*`) read and write with the browser Cloud client; access is enforced by `has_role(..., 'admin')` row rules, and the `/admin` layout only shapes the screen. Why: one enforcement point in the database.
- Orders are created and marked paid only on the server or by the `confirm_order` / `refund_order` SQL functions; prices always come from the database. Why: never deliver an ebook before a confirmed payment.
- Covers and samples are stored as paths in the private `ebook-public` bucket (public buckets are blocked) and turned into signed links on the server; full PDFs live in `ebook-files` and are signed only for paid buyers.
