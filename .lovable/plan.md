# Church CRM — Build Plan

A single-church admin CRM with members, a node-based automation builder, and SMS / Email / Telegram delivery. Deliverable in two phases so you can use it as soon as Phase 1 lands.

## Phase 1 — Foundation (this build)

**Auth & access**

- Email/password + Google sign-in (Lovable Cloud).
- All authenticated users are admins (single church). No public-facing pages.

**Members directory**

- Full name, gender, phone, email, date of birth, wedding anniversary, address, notes, tags.
- List view with search, filter (tag, has-birthday-this-month, etc.), CSV import/export.
- Add / edit / delete with validation.

**Settings**

- Church profile (name, address shown in templates).
- Add Option to add integration, telegram (Bot token, chat id), SMS Termii(Api key, Sender ID)
  - Email goes through Lovable Emails (your own verified domain, no Gmail app-script needed) or via google mail

**Visual automation builder**

- Node canvas with: **Trigger** → **Wait** → **Send SMS** / **Send Email** / **Send Telegram** nodes, with branching.
- Triggers: *Birthday* and *Wedding Anniversary*, with offset (e.g. "1 day before", "on the day", "3 days after").
- Wait node: duration in minutes / hours / days.
- Action nodes:
  - SMS: rich text with merge tags `{{first_name}}`, `{{title}}` (Bro/Sis from gender), `{{full_name}}`.
  - Email: drag-and-drop block editor (hero, heading, text, image, button blocks) with the same merge tags. Plain-text fallback auto-generated.
  - Telegram: HTML message to your church group chat (your existing format).
- Each automation can be enabled/disabled; shows last-run summary.

**Execution engine**

- A daily cron (pg_cron at 07:00 local) scans members for matching birthdays/anniversaries with each enabled trigger's offset and enqueues runs.
- A second cron every minute processes the run queue: respects waits, executes each node, logs every send.
- Idempotency: one run per (member, automation, year) so a daily restart can't double-send.

**Run history**

- Per-automation log: which member, which node, channel, status, error if any.

## Phase 2 — Polish (next pass, on request)

- Custom triggers (manual, on-tag-added, date field).
- More merge tags and conditional branching ("if has email").
- Template library, A/B variants.
- Member portal / self-update links.

## Technical notes (for reference)

- Stack: TanStack Start + Lovable Cloud (Supabase). All sends run server-side via `createServerFn` + a public cron route at `/api/public/cron/run-automations` called by pg_cron.
- Termii is called directly with `fetch` from the server function (Nigerian phone formatting included).
- Telegram is called directly with `fetch` from the server function.
- Email goes through Lovable Emails (queue + retry + suppression handled for us). You'll be prompted to set up your sender domain on first use.
- Visual builder uses **@xyflow/react** (React Flow) for the canvas.
- Email block editor uses **react-email-editor** (Unlayer) — proven drag-and-drop with HTML export.

## What I'll ask you for during the build

1. Your church name (for default sender ID & template footer).

After you approve this plan I'll start with Cloud + schema + auth + members, then the builder, then the execution engine, asking for the secrets above when each integration is wired.