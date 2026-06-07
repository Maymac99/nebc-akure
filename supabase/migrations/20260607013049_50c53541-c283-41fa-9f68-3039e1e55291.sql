ALTER TABLE public.app_settings
  ADD COLUMN IF NOT EXISTS whatsapp_api_key TEXT,
  ADD COLUMN IF NOT EXISTS whatsapp_gateway_url TEXT;

DROP POLICY IF EXISTS "Authenticated can manage attendance sessions" ON public.attendance_sessions;
CREATE POLICY "Admins manage attendance sessions"
  ON public.attendance_sessions FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Authenticated can manage attendance records" ON public.attendance_records;
CREATE POLICY "Admins manage attendance records"
  ON public.attendance_records FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));