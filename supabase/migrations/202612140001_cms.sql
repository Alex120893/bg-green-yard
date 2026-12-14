-- BG GREEN YARD CMS: initial schema. Run once in the NEW bg-green-yard-cms
-- Supabase project's SQL Editor as project owner. No passwords or keys here.
-- This creates storage/tables only; it does NOT install the admin application.
BEGIN;

CREATE SCHEMA IF NOT EXISTS cms_private;
REVOKE ALL ON SCHEMA cms_private FROM PUBLIC;
GRANT USAGE ON SCHEMA cms_private TO authenticated;
CREATE TABLE IF NOT EXISTS cms_private.administrators (
  email text PRIMARY KEY CHECK (email = lower(email)),
  created_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON cms_private.administrators FROM PUBLIC, anon, authenticated;
INSERT INTO cms_private.administrators(email) VALUES ('bg.greenyard@gmail.com') ON CONFLICT DO NOTHING;

-- A verified Auth account is required; user_metadata cannot grant privileges.
CREATE OR REPLACE FUNCTION public.cms_is_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM auth.users u
    JOIN cms_private.administrators a ON a.email = lower(u.email)
    WHERE u.id = auth.uid() AND u.email_confirmed_at IS NOT NULL
      AND (u.banned_until IS NULL OR u.banned_until < now())
  );
$$;
REVOKE ALL ON FUNCTION public.cms_is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cms_is_admin() TO authenticated;

CREATE TABLE IF NOT EXISTS public.cms_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  title_bg text NOT NULL,
  title_en text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.cms_categories(slug,title_bg,title_en,sort_order) VALUES
 ('landscaping','Озеленяване','Landscaping',0),
 ('maintenance','Поддръжка','Maintenance',1),
 ('irrigation','Поливни системи','Irrigation systems',2),
 ('lighting','Градинско осветление','Garden lighting',3),
 ('snow','Снегопочистване','Snow removal',4),
 ('before-after','Преди и след','Before and after',5)
ON CONFLICT (slug) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.cms_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('image','video')),
  source_path text NOT NULL,
  storage_path text UNIQUE,
  poster_path text,
  title_bg text NOT NULL DEFAULT '', title_en text NOT NULL DEFAULT '',
  description_bg text NOT NULL DEFAULT '', description_en text NOT NULL DEFAULT '',
  width integer CHECK (width > 0), height integer CHECK (height > 0),
  category_id uuid REFERENCES public.cms_categories(id) ON DELETE SET NULL,
  published boolean NOT NULL DEFAULT false,
  featured_home boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cms_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('post','service','banner','settings','translation')),
  slug text NOT NULL CHECK (slug ~ '^[a-z0-9_-]+$'),
  content_bg jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(content_bg) = 'object'),
  content_en jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(content_en) = 'object'),
  seo_title_bg text NOT NULL DEFAULT '', seo_title_en text NOT NULL DEFAULT '',
  seo_description_bg text NOT NULL DEFAULT '', seo_description_en text NOT NULL DEFAULT '',
  cover_media_id uuid REFERENCES public.cms_media(id) ON DELETE SET NULL,
  published boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(kind,slug)
);

CREATE TABLE IF NOT EXISTS public.cms_inquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 120),
  email text NOT NULL CHECK (length(email) <= 254),
  phone text NOT NULL CHECK (length(phone) <= 40),
  service text NOT NULL DEFAULT '', message text NOT NULL DEFAULT '',
  source text NOT NULL CHECK (source IN ('contact','calculator')),
  estimate jsonb,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','in_progress','completed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS cms_inquiries_created_idx ON public.cms_inquiries(created_at DESC);
CREATE INDEX IF NOT EXISTS cms_inquiries_status_idx ON public.cms_inquiries(status);
CREATE INDEX IF NOT EXISTS cms_media_display_idx ON public.cms_media(published,sort_order);
CREATE INDEX IF NOT EXISTS cms_documents_display_idx ON public.cms_documents(kind,published,sort_order);

CREATE OR REPLACE FUNCTION public.cms_touch_updated_at() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
REVOKE ALL ON FUNCTION public.cms_touch_updated_at() FROM PUBLIC;

-- Re-runnable migration: replace only the CMS-owned policies and triggers.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['cms_categories','cms_media','cms_documents','cms_inquiries'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated',t);
    EXECUTE format('GRANT SELECT,INSERT,UPDATE,DELETE ON public.%I TO authenticated',t);
    EXECUTE format('DROP POLICY IF EXISTS cms_admin_access ON public.%I',t);
    EXECUTE format('CREATE POLICY cms_admin_access ON public.%I FOR ALL TO authenticated USING ((SELECT public.cms_is_admin())) WITH CHECK ((SELECT public.cms_is_admin()))',t);
    IF t <> 'cms_categories' THEN
      EXECUTE format('DROP TRIGGER IF EXISTS cms_updated_at ON public.%I',t);
      EXECUTE format('CREATE TRIGGER cms_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.cms_touch_updated_at()',t);
    END IF;
  END LOOP;
END $$;
-- Public content must be served by a validated server-side projection, not by
-- exposing drafts, private settings or client inquiries through the browser API.
-- Anonymous insertion is deliberately disallowed. Contact API will persist
-- validated requests server-side using the project secret key.

-- Originals remain private (including draft uploads). The app issues short-lived
-- download URLs only after checking publish state or administrator permissions.
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
VALUES ('cms-originals','cms-originals',false,52428800,ARRAY['image/jpeg','image/png','image/webp','image/avif','video/mp4'])
ON CONFLICT(id) DO NOTHING;
DROP POLICY IF EXISTS cms_media_admin ON storage.objects;
CREATE POLICY cms_media_admin ON storage.objects FOR ALL TO authenticated
USING (bucket_id = 'cms-originals' AND (SELECT public.cms_is_admin()))
WITH CHECK (bucket_id = 'cms-originals' AND (SELECT public.cms_is_admin()));
COMMIT;

-- Verify creation without exposing any personal data or credentials:
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public' AND table_name IN ('cms_categories','cms_media','cms_documents','cms_inquiries')
ORDER BY table_name;
