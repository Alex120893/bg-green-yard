-- Optional additive migration for background admin push. Existing content and
-- authentication remain unchanged. Requires the original CMS schema.
BEGIN;
SET LOCAL lock_timeout='5s';
CREATE TABLE IF NOT EXISTS public.cms_push_subscriptions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 endpoint text NOT NULL UNIQUE CHECK (length(endpoint) BETWEEN 20 AND 2048),
 p256dh text NOT NULL CHECK (length(p256dh) BETWEEN 40 AND 200),
 auth text NOT NULL CHECK (length(auth) BETWEEN 10 AND 100),
 created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.cms_push_subscriptions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.cms_push_subscriptions FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,DELETE ON public.cms_push_subscriptions TO authenticated;
GRANT SELECT,DELETE ON public.cms_push_subscriptions TO service_role;
DROP POLICY IF EXISTS cms_own_push ON public.cms_push_subscriptions;
CREATE POLICY cms_own_push ON public.cms_push_subscriptions FOR ALL TO authenticated
USING (user_id=(SELECT auth.uid()) AND (SELECT public.cms_is_admin()))
WITH CHECK (user_id=(SELECT auth.uid()) AND (SELECT public.cms_is_admin()));
-- Do not grant browser access to anyone else's subscription or to private admin
-- identities. Delivery re-checks the current administrator allowlist and account.
CREATE OR REPLACE FUNCTION public.cms_active_push_targets() RETURNS TABLE(id uuid,endpoint text,p256dh text,auth text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT s.id,s.endpoint,s.p256dh,s.auth FROM public.cms_push_subscriptions s
 JOIN auth.users u ON u.id=s.user_id
 JOIN cms_private.administrators a ON a.email=lower(u.email)
 WHERE u.email_confirmed_at IS NOT NULL AND (u.banned_until IS NULL OR u.banned_until<now())
$$;
REVOKE ALL ON FUNCTION public.cms_active_push_targets() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.cms_active_push_targets() TO service_role;
NOTIFY pgrst,'reload schema';
COMMIT;
SELECT tablename,rowsecurity FROM pg_tables WHERE schemaname='public' AND tablename='cms_push_subscriptions';
