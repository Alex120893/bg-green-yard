import assert from "node:assert/strict";
const base = process.argv[2] || "http://127.0.0.1:3103";
const admin = await fetch(base + "/admin", { redirect: "manual" });
assert.equal(admin.status, 200, "/admin must not redirect to /bg/admin");
const html = await admin.text();
assert.ok(html.includes("noindex"));
assert.ok(html.includes("Проверка доступа"));
assert.ok(
  !html.includes("service_role") && !html.includes("SUPABASE_SECRET_KEY"),
);
for (const path of ["session", "data", "backup", "manage", "push"]) {
  const r = await fetch(base + "/api/admin/" + path);
  assert.equal(r.status, 401, path);
  const body = await r.text();
  assert.ok(!body.includes("inquiries") && !body.includes("source_path"));
}
for (const action of [
  "manage",
  "seed",
  "save",
  "document-draft",
  "push",
  "delete",
  "reorder",
  "upload",
  "video-poster",
  "restore",
  "restore-file",
  "file",
  "password",
  "logout",
]) {
  const r = await fetch(base + "/api/admin/" + action, {
    method: "POST",
    headers: {
      Origin: new URL(base).origin,
      "Content-Type": "application/json",
    },
    body: "{}",
  });
  assert.equal(r.status, 401, action);
}
const csrf = await fetch(base + "/api/admin/login", {
  method: "POST",
  headers: {
    Origin: "https://evil.example",
    "Content-Type": "application/json",
  },
  body: "{}",
});
assert.equal(csrf.status, 403);
const file = await fetch(base + "/media/not-a-uuid");
assert.equal(file.status, 404);
for (const path of [
  "/bg",
  "/en",
  "/bg/gallery",
  "/en/gallery",
  "/bg/services",
  "/bg/contact",
  "/bg/calculator",
])
  assert.equal((await fetch(base + path)).status, 200, path);
const home = await (await fetch(base + "/bg")).text();
assert.ok(home.includes("G-LQMY7RMSV1"));
assert.ok(home.includes("home-landscaping-title"));
console.log(
  "Admin HTTP: login route, noindex, anonymous read/write denial, CSRF rejection, invalid media denial, public pages and Analytics passed. Authenticated actions require a real admin session.",
);
