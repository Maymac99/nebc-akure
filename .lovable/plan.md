## 1. Test automation — make it reliably work

Symptom: clicking "Test automation" appears to do nothing. Fixes:

- In `testRunAutomation` (`src/lib/automations.functions.ts`):
  - Already creates a run with `current_node_id = first step after trigger`, so the trigger node is correctly skipped. Keep that.
  - Replace the silent `try { processRuns() } catch {}` with a real call that surfaces errors back to the user (so test failures show up as a toast instead of disappearing).
  - Tag the row with a sentinel (e.g. `last_error: "[TEST]"` cleared on success, or a `is_test` flag — see migration) so the UI can label it.
- In `processRuns`, when a step is a `whatsapp`/`sms`/`email` requiring data the test member lacks (no phone/email), the run is already marked `failed` with a clear message — surface this back through the test response.
- Confirm `processRuns` picks up `status=pending, resume_at=null`. It does (the OR filter handles null). No change needed there.

## 2. Upcoming runs — next 7 days with start time

- `listUpcomingRuns` currently returns every `pending|running` run. Replace with two buckets returned together:
  - **Scheduled (waiting)**: runs with `status='running'` and `resume_at <= now() + 7 days`, sorted by `resume_at` asc — each shows "Starts <date/time>".
  - **Pending now**: runs with `status='pending'` (next tick).
- Add a **forecast** of birthday/anniversary triggers in the next 7 days that have not yet enqueued: scan members and matching enabled automations, compute the date each would fire, and return as virtual rows ("Will start <date>") — purely read-only preview.
- Update `src/routes/_authenticated/runs.tsx` "Upcoming" section to render the three groups with explicit dates.

## 3. Admin user & role management

Add three new roles and a UI to invite/assign them.

- Migration extends `app_role` enum: `ushering_head`, `visitation`, `first_timer_lead`.
- New server fns in `src/lib/users.functions.ts` (admin-only via `requireSupabaseAuth` + `has_role admin` check):
  - `listAppUsers` — joins `profiles` + `user_roles`.
  - `inviteUser({ email, display_name, roles[] })` — uses `supabaseAdmin.auth.admin.inviteUserByEmail` then writes role rows. Loaded via `await import("@/integrations/supabase/client.server")` inside handler.
  - `setUserRoles({ user_id, roles[] })` and `removeUser({ user_id })`.
- New page `src/routes/_authenticated/users.tsx` (admin only): table of users with role chips, "Invite user" dialog, role multi-select.
- Add `/users` link to `app-shell` (visible only when current user is admin — query `user_roles` once in shell).
- Route-level access: extend `has_role` checks server-side; the sidebar hides items a user can't access.
  - Ushering Head: full access to **Attendance** only.
  - Visitation: read-only Attendance (mark/edit disabled; sees absentees report).
  - First-Timer Lead: full access to a **First Timers** view (created in §4) only.
- Add a `current_user_permissions` server fn the shell calls once to gate nav.

## 4. Attendance overhaul

### 4a. Schema (single migration)

```text
attendance_sessions
  + adult_count          int   default 0   -- counters per age group
  + youth_count          int   default 0
  + teen_count           int   default 0
  + children_count       int   default 0
  + online_count         int   default 0

attendance_records
  + member_kind          text  default 'member'  -- 'member' | 'first_timer' | 'non_member'
  + first_timer_id       uuid  null  references first_timers(id) on delete cascade
  -- relax unique key to cover (session_id, member_id) and (session_id, first_timer_id)

first_timers (NEW)
  id, session_id (first visit), full_name, address, gender, purpose,
  phone, email, promoted_member_id uuid null, created_by, created_at, updated_at
  -- once promoted, future attendance uses the resulting members.id

non_members (NEW or reuse first_timers with a status flag)
  Use a single table `visitors` with status: 'first_timer' | 'returning' | 'promoted'
  Promotion creates a `members` row and stamps `visitors.promoted_member_id`.
```

GRANTs + RLS for each new table; admins manage everything, ushering_head can insert/update visitors and attendance, visitation/first_timer_lead get scoped read.

### 4b. UI changes in `src/routes/_authenticated/attendance.$id.tsx`

- **Add first-timer** button → dialog with Name, Address, Gender, Purpose, Phone, Email. On save: insert a `visitors` row (status=first_timer) AND mark them present for this session via `attendance_records` (using `first_timer_id`).
- **Visitors / non-members section**: list `visitors` not yet promoted. Each row has Present/Absent toggle for this session and a **Promote to member** button (opens prefilled member form; on success links the visitor and replaces attendance row's `first_timer_id` with the new `member_id`).
- **Diaspora attendees**: collapsible "Diaspora visitors" section listing members tagged `diaspora` (currently excluded from the main list) with Present/Absent toggles so they can be checked in when they visit.
- **Counts panel**: 5 inline numeric fields (Adult / Youth / Teenagers / Children / Online) saved back to `attendance_sessions` with debounced auto-save.

### 4c. Reports

- Update `getAttendanceStats` to include adult/youth/teen/children/online totals per session, plus first-timer counts.
- Add a "Service summary" card on the session page showing the five-bucket breakdown + auto-computed Total = Adult + Youth + Teen + Children + Online + marked-present non-members.

## Technical Details

- Files to add: `src/lib/users.functions.ts`, `src/lib/visitors.functions.ts`, `src/routes/_authenticated/users.tsx`, `src/routes/_authenticated/first-timers.tsx` (for first-timer lead role).
- Files to edit: `src/lib/automations.functions.ts`, `src/lib/automation-engine.server.ts`, `src/lib/attendance.functions.ts`, `src/routes/_authenticated/runs.tsx`, `src/routes/_authenticated/attendance.$id.tsx`, `src/routes/_authenticated/attendance.index.tsx`, `src/components/app-shell.tsx`.
- Two migrations: (1) extend `app_role` enum + grants; (2) attendance counters + `visitors` table + record additions.
- Server fns use `requireSupabaseAuth`; admin-elevated mutations dynamically import `client.server` inside the handler.
- All visitor/role mutations validate input with Zod.

## Questions before I build

1. Should the **Visitation** role be allowed to mark presence, or strictly view absentees?
2. For the **Counts panel** (Adult/Youth/Teen/Children/Online): should it be totals you type in, or should it auto-fill from members' DOB-derived age and add the online number on top? I'm assuming **manual totals you type** — confirm.
3. Should a promoted visitor's prior attendance history carry over to their new member record?
