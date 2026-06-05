ALTER TABLE public.app_settings ADD COLUMN IF NOT EXISTS from_name text NOT NULL DEFAULT 'New Estate Baptist Church, Akure';
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS from_name text;