import assert from "node:assert/strict";
import fs from "node:fs";
import { PGlite } from "@electric-sql/pglite";
(async () => {
  const db = new PGlite();
  await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated;
 CREATE SCHEMA auth; CREATE SCHEMA storage;
 CREATE TABLE auth.users(id uuid PRIMARY KEY,email text,email_confirmed_at timestamptz,banned_until timestamptz);
 CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 GRANT USAGE ON SCHEMA auth TO authenticated; GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated;
 CREATE TABLE storage.buckets(id text PRIMARY KEY,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 CREATE TABLE storage.objects(id uuid DEFAULT gen_random_uuid(),bucket_id text);
 INSERT INTO auth.users(id,email,email_confirmed_at) VALUES ('00000000-0000-4000-8000-000000000001','bg.greenyard@gmail.com',now()),('00000000-0000-4000-8000-000000000002','visitor@example.invalid',now());`);
  const root = process.cwd() + "/";
  await db.exec(
    fs.readFileSync(root + "supabase/migrations/202612140001_cms.sql", "utf8"),
  );
  await db.exec(`INSERT INTO public.cms_documents(id,kind,slug,content_bg,published) VALUES ('00000000-0000-4000-8000-000000000010','service','original','{"title":"Original"}',true);
 INSERT INTO public.cms_media(id,kind,source_path,published) VALUES ('00000000-0000-4000-8000-000000000011','image','/original.jpg',true);
 INSERT INTO public.cms_inquiries(id,name,email,phone,source,message) VALUES ('00000000-0000-4000-8000-000000000012','Private Name','private@example.invalid','1234567','contact','Private message');`);
  const sql = fs.readFileSync(
    root + "supabase/migrations/202612140002_cms_management_foundation.sql",
    "utf8",
  );
  await db.exec(sql);
  await db.exec(sql);
  const rows = async (q) => (await db.query(q)).rows;
  assert.equal(
    (await rows("SELECT count(*)::int AS n FROM cms_versions"))[0].n,
    2,
    "Baseline does not duplicate",
  );
  assert.equal(
    (await rows("SELECT published FROM cms_documents"))[0].published,
    true,
  );
  assert.equal(
    (await rows("SELECT source_path FROM cms_media"))[0].source_path,
    "/original.jpg",
  );
  assert.equal(
    (await rows("SELECT count(*)::int AS n FROM cms_inquiries"))[0].n,
    1,
  );
  await db.exec(`SET ROLE authenticated; SET request.jwt.claim.sub='00000000-0000-4000-8000-000000000001';
 UPDATE public.cms_documents SET content_bg='{"title":"Changed"}' WHERE slug='original';
 UPDATE public.cms_media SET deleted_at=now() WHERE source_path='/original.jpg';
 UPDATE public.cms_media SET deleted_at=null WHERE source_path='/original.jpg';
 UPDATE public.cms_inquiries SET status='in_progress' WHERE id='00000000-0000-4000-8000-000000000012';
 INSERT INTO public.cms_inquiry_comments(inquiry_id,author_id,body) VALUES ('00000000-0000-4000-8000-000000000012',auth.uid(),'Private admin comment');
 INSERT INTO public.cms_configurations(key,draft) VALUES ('homepage','{"title":"draft"}');
 UPDATE public.cms_configurations SET draft='{"title":"draft2"}' WHERE key='homepage';`);
  const config = (
    await rows("SELECT revision::int,published,draft FROM cms_configurations")
  )[0];
  assert.equal(config.revision, 2);
  assert.equal(config.published, null);
  assert.equal(config.draft.title, "draft2");
  assert.equal(
    (
      await rows(
        "SELECT count(*)::int AS n FROM cms_versions WHERE entity_table='cms_documents'",
      )
    )[0].n,
    2,
  );
  const audit = await rows("SELECT * FROM cms_audit_log");
  assert.equal(audit.length, 7);
  assert.ok(!JSON.stringify(audit).includes("Private Name"));
  assert.ok(!JSON.stringify(audit).includes("Private message"));
  assert.ok(!JSON.stringify(audit).includes("Private admin comment"));
  const status = audit.find((a) => a.entity_table === "cms_inquiries");
  assert.equal(status.previous_status, "new");
  assert.equal(status.next_status, "in_progress");
  await assert.rejects(
    db.exec("DELETE FROM public.cms_audit_log"),
    /permission denied/,
  );
  await assert.rejects(
    db.exec("UPDATE public.cms_versions SET snapshot='{}'"),
    /permission denied/,
  );
  await db.exec(
    `SET request.jwt.claim.sub='00000000-0000-4000-8000-000000000002';`,
  );
  for (const table of [
    "cms_configurations",
    "cms_versions",
    "cms_audit_log",
    "cms_inquiry_comments",
    "cms_albums",
  ])
    assert.equal(
      (await rows(`SELECT count(*)::int AS n FROM public.${table}`))[0].n,
      0,
      table + " must be hidden from non-admin",
    );
  await assert.rejects(
    db.exec("INSERT INTO public.cms_configurations(key) VALUES ('seo')"),
    /row-level security/,
  );
  await db.exec("RESET ROLE; SET ROLE anon;");
  await assert.rejects(
    db.exec("SELECT * FROM public.cms_versions"),
    /permission denied/,
  );
  await db.close();
  console.log(
    "PASS: both migrations executed; rerun/idempotence; baseline retention; original data/publication unchanged; admin mutation/audit/version capture; soft-delete/restore; draft separation/revision; non-admin and anon denial; audit immutability; no inquiry PII in audit.",
  );
})().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
