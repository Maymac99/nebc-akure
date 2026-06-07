## Goal

Reconfigure WhatsApp end-to-end against the new OpenWA gateway
(`https://openwa-production-cef0.up.railway.app/api/docs`), add a
"Send to group" option to the WhatsApp automation step, and make sending
test messages possible both from Settings and from inside the automation
builder.

## New OpenWA API (what changes)

- Auth header is now `x-api-key: <API_KEY>` (not `api_key`/`Bearer`).
- All sends are scoped to a session:
  `POST /api/sessions/{sessionId}/messages/send-text`
  body: `{ "chatId": "234XXXXXXXXXX@c.us" | "<groupId>@g.us", "text": "..." }`
- Image send:
  `POST /api/sessions/{sessionId}/messages/send-image`
  body: `{ chatId, url, caption?, filename? }`
- Group list (for picker):
  `GET /api/sessions/{sessionId}/groups` → array with `id` + `name`/`subject`
- Validate key: `POST /api/auth/validate` with `x-api-key`.

## 1. Settings (Settings → WhatsApp tab)

Add a `whatsapp_session_id` column to `app_settings` and update the form:

- **Gateway URL** (existing) — e.g. `https://openwa-production-cef0.up.railway.app`
- **API key** (existing, renamed label to "OpenWA API key")
- **Session ID** (new) — text input
- **Test send** block:
  - Target type select: *Direct number* / *Group*
  - If *Direct number*: phone input (existing behavior)
  - If *Group*: dropdown populated by calling a new
    `listWhatsAppGroups` server fn that hits
    `GET /api/sessions/{sessionId}/groups`
  - Optional test message text (defaults to "Test from {{church_name}}")
  - "Send test" button

The save flow persists session_id alongside the other WhatsApp fields.

## 2. Channel sender rewrite (`src/lib/channels.server.ts`)

Rewrite `sendWhatsApp` to:

- Require `whatsapp_gateway_url`, `whatsapp_api_key`, `whatsapp_session_id`.
- Accept either `{ kind: "phone", value }` or `{ kind: "group", value }` as target.
- Build `chatId`: phone → `${formatNigerianPhone(value)}@c.us`,
  group → value already ends with `@g.us` (or append it).
- POST to `${gateway}/api/sessions/${sessionId}/messages/send-text` with
  header `x-api-key`.
- Image path uses `send-image` with `{ url, caption }` (no `base64` for now).

Return shape stays `{ success, messageId?, error? }`.

Add a `listOpenWAGroups(settings)` helper that returns
`[{ id, name }]` from `/api/sessions/{sessionId}/groups`.

## 3. New server functions (`src/lib/whatsapp.functions.ts`)

- `listWhatsAppGroups()` — reads settings, calls `listOpenWAGroups`, returns
  the dropdown payload. Admin-only.
- `sendWhatsAppTest({ target: { kind, value }, message })` — used by both
  Settings and the Automation Builder's "Send test" button.

Extend `testIntegration` to accept the new shape OR add a thin wrapper that
calls `sendWhatsAppTest`. (Pick wrapper to keep `testIntegration` intact for
SMS/Telegram.)

## 4. Automation step — "Send WhatsApp"

In `src/components/automation-builder.tsx`, expand the whatsapp inspector:

- New field **Send to**: *Member's number* (default) | *Group*
- If *Group*: a dropdown populated by `listWhatsAppGroups` showing group
  names; selecting one stores the group id on node data
  (`{ target_kind: "group", group_id, group_name }`).
- Existing message textarea stays (HTML stripped → text for OpenWA; we'll
  convert basic `<b>`/`<i>`/`<a>` into plain text + URL since WhatsApp
  text doesn't render HTML).
- Add **"Send test"** button in the inspector that calls
  `sendWhatsAppTest` with the configured target (for group: send to the
  selected group; for member: prompt for a test phone number inline).

In `src/lib/automation-engine.server.ts` update the `whatsapp` branch:

- If `node.data.target_kind === "group"` use `{ kind: "group", value: group_id }`.
- Else fall back to member phone (existing behavior).

## 5. Database migration

```sql
ALTER TABLE public.app_settings
  ADD COLUMN IF NOT EXISTS whatsapp_session_id text;
```
No new grants (existing app_settings policies cover it).

## Technical details

- Files touched:
  - `supabase/migrations/<ts>_whatsapp_session_id.sql` (new)
  - `src/lib/channels.server.ts` (rewrite `sendWhatsApp` + add `listOpenWAGroups`)
  - `src/lib/whatsapp.functions.ts` (new server fns: list groups, test send)
  - `src/lib/settings.functions.ts` (add `whatsapp_session_id` to zod + update)
  - `src/routes/_authenticated/settings.tsx` (WhatsApp tab UI + group picker)
  - `src/components/automation-builder.tsx` (target picker + test button)
  - `src/lib/automation-engine.server.ts` (route group vs member)
  - `src/integrations/supabase/types.ts` will regenerate after migration
- Phone normalization for Nigerian numbers stays unchanged.
- HTML in stored whatsapp message is stripped to plain text before sending
  (OpenWA text doesn't render HTML); link tags become `text (url)`.

## What I'm NOT doing this turn

- Group multi-select / broadcast lists.
- Auto-creating the OpenWA session or scanning a QR code from inside the
  app — you create/start the session in the OpenWA dashboard, then paste
  the session id.
- Webhook/inbound message handling.
