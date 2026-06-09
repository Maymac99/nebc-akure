
-- Counts on session
ALTER TABLE public.attendance_sessions
  ADD COLUMN IF NOT EXISTS adult_count int NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS youth_count int NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS teen_count int NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS children_count int NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS online_count int NOT NULL DEFAULT 0;

-- Visitors table
CREATE TABLE IF NOT EXISTS public.visitors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  gender text,
  address text,
  purpose text,
  phone text,
  email text,
  status text NOT NULL DEFAULT 'first_timer', -- first_timer | returning | promoted
  first_session_id uuid REFERENCES public.attendance_sessions(id) ON DELETE SET NULL,
  promoted_member_id uuid REFERENCES public.members(id) ON DELETE SET NULL,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.visitors TO authenticated;
GRANT ALL ON public.visitors TO service_role;
ALTER TABLE public.visitors ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Manage visitors"
  ON public.visitors
  FOR ALL TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'ushering_head')
    OR public.has_role(auth.uid(), 'first_timer_lead')
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'ushering_head')
    OR public.has_role(auth.uid(), 'first_timer_lead')
  );

CREATE POLICY "Visitation reads visitors"
  ON public.visitors
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'visitation'));

CREATE TRIGGER touch_visitors BEFORE UPDATE ON public.visitors
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- attendance_records: support visitor rows
ALTER TABLE public.attendance_records
  ADD COLUMN IF NOT EXISTS visitor_id uuid REFERENCES public.visitors(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS member_kind text NOT NULL DEFAULT 'member';

-- Drop the old (session_id, member_id) unique so member_id can become nullable when visitor_id is set.
ALTER TABLE public.attendance_records DROP CONSTRAINT IF EXISTS attendance_records_session_id_member_id_key;
ALTER TABLE public.attendance_records ALTER COLUMN member_id DROP NOT NULL;

-- New partial unique indexes: one of member_id / visitor_id is set per row.
CREATE UNIQUE INDEX IF NOT EXISTS ux_att_session_member
  ON public.attendance_records (session_id, member_id) WHERE member_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS ux_att_session_visitor
  ON public.attendance_records (session_id, visitor_id) WHERE visitor_id IS NOT NULL;

-- Allow Ushering Head / Visitation to interact with attendance.
DROP POLICY IF EXISTS "Admins manage attendance records" ON public.attendance_records;
CREATE POLICY "Manage attendance records"
  ON public.attendance_records
  FOR ALL TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'ushering_head')
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'ushering_head')
  );
CREATE POLICY "Visitation reads attendance records"
  ON public.attendance_records
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'visitation'));

DROP POLICY IF EXISTS "Admins manage attendance sessions" ON public.attendance_sessions;
CREATE POLICY "Manage attendance sessions"
  ON public.attendance_sessions
  FOR ALL TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'ushering_head')
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'ushering_head')
  );
CREATE POLICY "Visitation reads attendance sessions"
  ON public.attendance_sessions
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'visitation'));

-- Members read for ushering / visitation / first_timer_lead (they need to look up names)
CREATE POLICY "Staff read members"
  ON public.members
  FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'ushering_head')
    OR public.has_role(auth.uid(), 'visitation')
    OR public.has_role(auth.uid(), 'first_timer_lead')
  );
CREATE POLICY "Ushering inserts members"
  ON public.members
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(), 'ushering_head')
    OR public.has_role(auth.uid(), 'first_timer_lead')
  );
