-- Campaign status enum
CREATE TYPE public.campaign_status AS ENUM ('draft','scheduled','sending','completed','failed','canceled');
CREATE TYPE public.campaign_channel AS ENUM ('sms','email');
CREATE TYPE public.recipient_status AS ENUM ('pending','sent','failed','skipped');

CREATE TABLE public.campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  channel campaign_channel NOT NULL,
  status campaign_status NOT NULL DEFAULT 'draft',
  -- SMS: { message }   Email: { subject, blocks: [...], html, plainText }
  content jsonb NOT NULL DEFAULT '{}'::jsonb,
  -- { mode: 'all'|'tags'|'manual', tags: [], include_ids: [], exclude_ids: [] }
  audience jsonb NOT NULL DEFAULT '{"mode":"all","tags":[],"include_ids":[],"exclude_ids":[]}'::jsonb,
  scheduled_at timestamptz,
  started_at timestamptz,
  completed_at timestamptz,
  total_recipients int NOT NULL DEFAULT 0,
  sent_count int NOT NULL DEFAULT 0,
  failed_count int NOT NULL DEFAULT 0,
  last_error text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.campaigns TO authenticated;
GRANT ALL ON public.campaigns TO service_role;
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage campaigns" ON public.campaigns
  FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));

CREATE TRIGGER trg_campaigns_updated BEFORE UPDATE ON public.campaigns
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE public.campaign_recipients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  member_id uuid NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  status recipient_status NOT NULL DEFAULT 'pending',
  error text,
  sent_at timestamptz,
  UNIQUE (campaign_id, member_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.campaign_recipients TO authenticated;
GRANT ALL ON public.campaign_recipients TO service_role;
ALTER TABLE public.campaign_recipients ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage recipients" ON public.campaign_recipients
  FOR ALL TO authenticated
  USING (has_role(auth.uid(),'admin')) WITH CHECK (has_role(auth.uid(),'admin'));

CREATE INDEX idx_recipients_campaign_status ON public.campaign_recipients(campaign_id, status);
CREATE INDEX idx_campaigns_status_sched ON public.campaigns(status, scheduled_at);