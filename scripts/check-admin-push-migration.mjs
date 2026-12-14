import assert from "node:assert/strict";
import fs from "node:fs";
import { PGlite } from "@electric-sql/pglite";
const db = new PGlite();
try {
  await db.exec(`CREATE ROLE anon;CREATE ROLE authenticated;CREATE ROLE service_role;CREATE SCHEMA auth;CREATE SCHEMA storage;
 CREATE TABLE auth.users(id uuid PRIMARY KEY,email text,email_confirmed_at timestamptz,banned_until timestamptz);
 CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 GRANT USAGE ON SCHEMA auth TO authenticated;GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated;
 CREATE TABLE storage.buckets(id text PRIMARY KEY,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);CREATE TABLE storage.objects(id uuid DEFAULT gen_random_uuid(),bucket_id text);
 INSERT INTO auth.users VALUES('00000000-0000-4000-8000-000000000001','bg.greenyard@gmail.com',now(),null),('00000000-0000-4000-8000-000000000002','visitor@example.invalid',now(),null);`);
  await db.exec(
    fs.readFileSync("supabase/migrations/202612140001_cms.sql", "utf8"),
  );
  const sql = fs.readFileSync(
    "supabase/migrations/202612140003_admin_push_subscriptions.sql",
    "utf8",
  );
  await db.exec(sql);
  await db.exec(sql);
  await db.exec(`SET ROLE authenticated;SET request.jwt.claim.sub='00000000-0000-4000-8000-000000000001';
 INSERT INTO public.cms_push_subscriptions(user_id,endpoint,p256dh,auth) VALUES(auth.uid(),'https://fcm.googleapis.com/fcm/send/fixture','${"a".repeat(87)}','${"b".repeat(22)}');`);
  assert.equal(
    (await db.query("SELECT * FROM cms_push_subscriptions")).rows.length,
    1,
  );
  await assert.rejects(
    db.exec("SELECT * FROM public.cms_active_push_targets()"),
    /permission denied/,
  );
  await assert.rejects(
    db.exec(
      `INSERT INTO public.cms_push_subscriptions(user_id,endpoint,p256dh,auth) VALUES('00000000-0000-4000-8000-000000000002','https://fcm.googleapis.com/fcm/send/other','${"a".repeat(87)}','${"b".repeat(22)}')`,
    ),
    /row-level security/,
  );
  await db.exec(
    `SET request.jwt.claim.sub='00000000-0000-4000-8000-000000000002';`,
  );
  assert.equal(
    (await db.query("SELECT * FROM cms_push_subscriptions")).rows.length,
    0,
  );
  await assert.rejects(
    db.exec(
      `INSERT INTO cms_push_subscriptions(user_id,endpoint,p256dh,auth) VALUES(auth.uid(),'https://fcm.googleapis.com/fcm/send/visitor','${"a".repeat(87)}','${"b".repeat(22)}')`,
    ),
    /row-level security/,
  );
  await db.exec("RESET ROLE;SET ROLE service_role;");
  assert.equal(
    (await db.query("SELECT * FROM cms_active_push_targets()")).rows.length,
    1,
  );
  await db.exec(
    `RESET ROLE;UPDATE auth.users SET banned_until=now()+interval '1 day' WHERE id='00000000-0000-4000-8000-000000000001';SET ROLE service_role;`,
  );
  assert.equal(
    (await db.query("SELECT * FROM cms_active_push_targets()")).rows.length,
    0,
  );
  await db.exec(
    `RESET ROLE;UPDATE auth.users SET banned_until=null WHERE id='00000000-0000-4000-8000-000000000001';DELETE FROM cms_private.administrators;SET ROLE service_role;`,
  );
  assert.equal(
    (await db.query("SELECT * FROM cms_active_push_targets()")).rows.length,
    0,
  );
  await db.exec("RESET ROLE;SET ROLE anon;");
  await assert.rejects(
    db.exec("SELECT * FROM cms_push_subscriptions"),
    /permission denied/,
  );
  console.log(
    "Push migration: additive rerun, own-admin subscriptions only, anon/non-admin denial, service-only target lookup, banned/revoked-admin filtering passed on PostgreSQL.",
  );
} finally {
  await db.close();
}
