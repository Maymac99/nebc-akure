## 1. Email editor: rows/columns + style panel + HTML↔blocks sync

Rebuild `src/components/email-block-editor.tsx` and `src/lib/email-blocks.tsx`:

- **New schema**: top-level `rows[]`; each row has `bgColor`, `padding`, `border` (width/color/radius), and `columns[]` (1–4). Each column has its own `bgColor`/`padding`/`border` and a list of content blocks (heading, text, image, button, divider, spacer) — same block types as today.
- **Canvas**: stacked rows; inside each row, columns laid out as a responsive table (table-based HTML for email-client compatibility, flex on the editor screen). Click a row/column/block to open a right-side **Style panel** (bg color, padding, border width/color/radius, text alignment, column count picker for rows).
- **Toolbar**: "Add row" with column-count presets (1, 2, 3, 1+2, 2+1); inside a column, "+ Add block" menu.
- **Tabs**: Design | HTML | Preview.
  - HTML tab is editable. On blur/Apply, we parse the HTML back into the row/column/block schema (best-effort: recognized table layout = rows/cols; `<h1-3>`, `<p>`, `<img>`, `<a class="btn">`, `<hr>`, spacer divs → blocks; unrecognized markup falls into a single `html` passthrough block per column so nothing is lost).
  - Switching back to Design re-renders from the parsed schema.
- **Renderer** (`renderEmail`): emits table-based responsive HTML wrapping rows → `<table>` rows, columns → `<td>` with inline styles; existing merge-tag logic preserved.
- **Migration**: existing flat `blocks[]` content is auto-wrapped into a single row with one column on load (no DB migration needed; handled in the loader).

## 2. SharePoint Excel → members (manual sync, children inherit parent contact)

- Link the **Microsoft SharePoint** connector via `standard_connectors--connect` (you'll authorize once).
- New server fn `syncMembersFromSharepoint` (admin-only): fetches the file via the gateway, parses the workbook with `xlsx` (Worker-safe), maps columns to member fields, then post-processes:
  - Group rows by normalized phone number.
  - For any row with empty email, fill it from another row in the same phone group that has an email (parent's email).
  - Upsert by composite key (phone + full_name) so re-syncs don't duplicate.
- New **"Sync from SharePoint"** button on `/members` that calls the fn and toasts a summary (added / updated / inherited-email count). The file URL is stored server-side as a constant (you provided it).

## 3. Gmail sending (per-admin Google OAuth)

Per-user OAuth, not the workspace connector — each admin signs in with their own Google.

- Add **Settings → Google Email** card: "Connect Google" button that triggers a Google OAuth popup with the `gmail.send` scope. Tokens are stored per-admin in a new `user_google_tokens` table (RLS: each admin reads/writes only their own row).
- The OAuth client ID/secret are project-wide secrets I'll request (`GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`). I'll create a public callback route `/api/public/google-oauth/callback` to exchange the code.
- New server helper `sendGmail(userId, to, subject, html)`: pulls/refreshes the admin's tokens, posts to `gmail.googleapis.com/.../messages/send` with a base64url-encoded RFC2822 message.
- Wire campaign email sender (`campaign-engine.server.ts`) and any future automation email step to call `sendGmail` using the campaign's `created_by` admin tokens. If that admin isn't connected → recipient marked failed with a clear "Connect Google in Settings" error.

## Technical details

- New tables (one migration):
  - `user_google_tokens` (user_id PK, access_token, refresh_token, expiry, scope, email)
- New files:
  - `src/lib/sharepoint-sync.functions.ts`, `src/lib/sharepoint-sync.server.ts`
  - `src/lib/google-oauth.server.ts`, `src/lib/gmail.server.ts`, `src/lib/google-oauth.functions.ts`
  - `src/routes/api/public/google-oauth/callback.ts`
- Updated files:
  - `src/components/email-block-editor.tsx` (full rebuild)
  - `src/lib/email-blocks.tsx` (new schema + renderer + back-compat loader)
  - `src/lib/campaign-engine.server.ts` (route email through `sendGmail`)
  - `src/routes/_authenticated/members.index.tsx` (Sync button)
  - `src/routes/_authenticated/settings.tsx` (Google connect card)
- Secrets I'll need from you after approval: `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET` (I'll give you the redirect URI to paste into Google Cloud Console).
- `xlsx` will be added via `bun add xlsx`.

## What I'm NOT doing this turn
- Cron-based auto-sync (you chose manual).
- Daily scheduled campaign cron wiring (already exists, untouched).
- Backfilling the existing `campaigns.content` rows — old single-column layout still renders fine via the back-compat wrapper.
