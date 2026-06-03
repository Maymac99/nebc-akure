CREATE TABLE public.user_google_tokens (
  user_id uuid NOT NULL PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  access_token text NOT NULL,
  refresh_token text NOT NULL,
  scope text,
  expiry timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_google_tokens TO authenticated;
GRANT ALL ON public.user_google_tokens TO service_role;
ALTER TABLE public.user_google_tokens ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own google tokens"
  ON public.user_google_tokens FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE TRIGGER trg_user_google_tokens_updated
  BEFORE UPDATE ON public.user_google_tokens
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();