-- BG GREEN YARD: additive CMS management foundation.
-- Prerequisite: 202612140001_cms.sql has already been applied.
-- Run in SQL Editor of the EXISTING bg-green-yard-cms project as owner.
-- Does not change prices, publication, authentication, bucket limits or originals.
-- Creates no administrator accounts and contains no secrets.
BEGIN;
SET LOCAL lock_timeout = '5s';

DO $$
BEGIN
  IF to_regclass('public.cms_documents') IS NULL
     OR to_regclass('public.cms_media') IS NULL
     OR to_regclass('public.cms_inquiries') IS NULL
     OR to_regprocedure('public.cms_is_admin()') IS NULL THEN
    RAISE EXCEPTION 'Initial CMS schema is missing. Use the existing CMS project, not a new database.';
  END IF;
END $$;

-- Nullable soft-delete markers do not hide or delete any existing record.
ALTER TABLE public.cms_documents ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
ALTER TABLE public.cms_media ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
ALTER TABLE public.cms_media ADD COLUMN IF NOT EXISTS alt_bg text NOT NULL DEFAULT '';
ALTER TABLE public.cms_media ADD COLUMN IF NOT EXISTS alt_en text NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS public.cms_albums (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title_bg text NOT NULL CHECK (length(title_bg) BETWEEN 1 AND 200),
  title_en text NOT NULL DEFAULT '' CHECK (length(title_en) <= 200),
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.cms_album_media (
  album_id uuid NOT NULL REFERENCES public.cms_albums(id) ON DELETE CASCADE,
  media_id uuid NOT NULL REFERENCES public.cms_media(id) ON DELETE CASCADE,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  PRIMARY KEY (album_id, media_id)
);

-- Only known configuration namespaces; no arbitrary SQL or executable code.
-- Draft and published values are independent: saving a draft cannot change live data.
-- No rows are seeded here: existing site defaults remain in effect.
CREATE TABLE IF NOT EXISTS public.cms_configurations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE CHECK (key IN (
    'homepage','calculator','contacts','social','appearance','languages',
    'banners','promotions','hours','notifications','integrations','seo','redirects'
  )),
  draft jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(draft) = 'object'),
  published jsonb CHECK (published IS NULL OR jsonb_typeof(published) = 'object'),
  revision bigint NOT NULL DEFAULT 1 CHECK (revision > 0),
  published_at timestamptz,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE public.cms_configurations IS
  'Non-secret CMS configuration only. API credentials must remain in server environment variables. Application validates each namespace before publication.';

CREATE TABLE IF NOT EXISTS public.cms_inquiry_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inquiry_id uuid NOT NULL REFERENCES public.cms_inquiries(id) ON DELETE CASCADE,
  author_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  body text NOT NULL CHECK (length(btrim(body)) BETWEEN 1 AND 10000),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Version snapshots are private and append-only for application users.
CREATE TABLE IF NOT EXISTS public.cms_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_table text NOT NULL CHECK (entity_table IN ('cms_documents','cms_media','cms_configurations','cms_albums')),
  entity_id uuid NOT NULL,
  operation text NOT NULL CHECK (operation IN ('BASELINE','INSERT','UPDATE','DELETE')),
  snapshot jsonb NOT NULL CHECK (jsonb_typeof(snapshot) = 'object'),
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
-- Do not retain customer names/messages or credentials in audit metadata.
CREATE TABLE IF NOT EXISTS public.cms_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  entity_table text NOT NULL,
  entity_id uuid NOT NULL,
  operation text NOT NULL CHECK (operation IN ('INSERT','UPDATE','DELETE')),
  changed_fields text[] NOT NULL DEFAULT ARRAY[]::text[],
  previous_status text,
  next_status text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS cms_versions_entity_idx ON public.cms_versions(entity_table, entity_id, created_at DESC, id);
CREATE INDEX IF NOT EXISTS cms_audit_created_idx ON public.cms_audit_log(created_at DESC, id);
CREATE INDEX IF NOT EXISTS cms_audit_entity_idx ON public.cms_audit_log(entity_table, entity_id, created_at DESC);
CREATE INDEX IF NOT EXISTS cms_comments_inquiry_idx ON public.cms_inquiry_comments(inquiry_id, created_at);
CREATE INDEX IF NOT EXISTS cms_album_media_media_idx ON public.cms_album_media(media_id);
CREATE INDEX IF NOT EXISTS cms_media_deleted_idx ON public.cms_media(deleted_at);
CREATE INDEX IF NOT EXISTS cms_documents_deleted_idx ON public.cms_documents(deleted_at);

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['cms_albums','cms_album_media','cms_configurations','cms_inquiry_comments'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC, anon, authenticated', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', t);
    EXECUTE format('DROP POLICY IF EXISTS cms_admin_access ON public.%I', t);
    EXECUTE format('CREATE POLICY cms_admin_access ON public.%I FOR ALL TO authenticated USING ((SELECT public.cms_is_admin())) WITH CHECK ((SELECT public.cms_is_admin()))', t);
  END LOOP;
  FOREACH t IN ARRAY ARRAY['cms_versions','cms_audit_log'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC, anon, authenticated', t);
    EXECUTE format('GRANT SELECT ON public.%I TO authenticated', t);
    EXECUTE format('DROP POLICY IF EXISTS cms_admin_read ON public.%I', t);
    EXECUTE format('CREATE POLICY cms_admin_read ON public.%I FOR SELECT TO authenticated USING ((SELECT public.cms_is_admin()))', t);
  END LOOP;
END $$;

-- Capture versions inside the same transaction as a content change.
-- Inquiries are audited with status/field names only, never full snapshots.
CREATE OR REPLACE FUNCTION cms_private.cms_record_change_v2() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  before_row jsonb;
  after_row jsonb;
  row_data jsonb;
  row_id uuid;
  fields text[];
BEGIN
  before_row := CASE WHEN TG_OP = 'INSERT' THEN '{}'::jsonb ELSE to_jsonb(OLD) END;
  after_row := CASE WHEN TG_OP = 'DELETE' THEN '{}'::jsonb ELSE to_jsonb(NEW) END;
  IF TG_OP = 'UPDATE' AND before_row = after_row THEN RETURN NEW; END IF;
  row_data := CASE WHEN TG_OP = 'DELETE' THEN before_row ELSE after_row END;
  row_id := (row_data->>'id')::uuid;
  SELECT coalesce(array_agg(k ORDER BY k), ARRAY[]::text[]) INTO fields
  FROM (
    SELECT jsonb_object_keys(before_row || after_row) AS k
  ) keys
  WHERE (before_row->k) IS DISTINCT FROM (after_row->k)
    AND k NOT IN ('updated_at','created_at');
  INSERT INTO public.cms_audit_log(actor_id,entity_table,entity_id,operation,changed_fields,previous_status,next_status)
  VALUES(auth.uid(),TG_TABLE_NAME,row_id,TG_OP,fields,
    CASE WHEN TG_TABLE_NAME = 'cms_inquiries' THEN before_row->>'status' END,
    CASE WHEN TG_TABLE_NAME = 'cms_inquiries' THEN after_row->>'status' END);
  IF TG_TABLE_NAME IN ('cms_documents','cms_media','cms_configurations','cms_albums') THEN
    INSERT INTO public.cms_versions(entity_table,entity_id,operation,snapshot,actor_id)
    VALUES(TG_TABLE_NAME,row_id,TG_OP,row_data,auth.uid());
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION cms_private.cms_record_change_v2() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION cms_private.cms_configuration_revision_v2() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  NEW.revision := OLD.revision + 1;
  NEW.updated_at := now();
  NEW.updated_by := auth.uid();
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION cms_private.cms_configuration_revision_v2() FROM PUBLIC, anon, authenticated;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['cms_documents','cms_media','cms_configurations','cms_albums','cms_inquiries','cms_inquiry_comments'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS cms_record_change_v2 ON public.%I',t);
    EXECUTE format('CREATE TRIGGER cms_record_change_v2 AFTER INSERT OR UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION cms_private.cms_record_change_v2()',t);
  END LOOP;
END $$;
DROP TRIGGER IF EXISTS cms_configuration_revision_v2 ON public.cms_configurations;
CREATE TRIGGER cms_configuration_revision_v2 BEFORE UPDATE ON public.cms_configurations
FOR EACH ROW EXECUTE FUNCTION cms_private.cms_configuration_revision_v2();
DROP TRIGGER IF EXISTS cms_updated_at ON public.cms_albums;
CREATE TRIGGER cms_updated_at BEFORE UPDATE ON public.cms_albums
FOR EACH ROW EXECUTE FUNCTION public.cms_touch_updated_at();

-- Save the existing records once before future edits, without modifying them.
INSERT INTO public.cms_versions(entity_table,entity_id,operation,snapshot)
SELECT 'cms_documents',d.id,'BASELINE',to_jsonb(d) FROM public.cms_documents d
WHERE NOT EXISTS (SELECT 1 FROM public.cms_versions v WHERE v.entity_table='cms_documents' AND v.entity_id=d.id);
INSERT INTO public.cms_versions(entity_table,entity_id,operation,snapshot)
SELECT 'cms_media',m.id,'BASELINE',to_jsonb(m) FROM public.cms_media m
WHERE NOT EXISTS (SELECT 1 FROM public.cms_versions v WHERE v.entity_table='cms_media' AND v.entity_id=m.id);

-- Supabase PostgREST learns the added tables/columns after this transaction commits.
NOTIFY pgrst, 'reload schema';
COMMIT;

-- Expected result: six rows, all row_security = true. No private data returned.
SELECT tablename, rowsecurity AS row_security FROM pg_tables
WHERE schemaname='public' AND tablename IN (
 'cms_albums','cms_album_media','cms_configurations',
 'cms_inquiry_comments','cms_versions','cms_audit_log'
) ORDER BY tablename;
