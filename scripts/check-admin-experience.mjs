import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import ts from "typescript";
const require = createRequire(import.meta.url);
function load(path) {
  const result = { exports: {} };
  const source = ts.transpileModule(fs.readFileSync(path, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  }).outputText;
  new Function("require", "module", "exports", source)(
    require,
    result,
    result.exports,
  );
  return result.exports;
}
const { inquirySeries, changedRecord, publicationLabel } = load(
  "lib/cms/admin-experience.ts",
);
const { allowedPushEndpoint, pushSubscriptionSchema } = load(
  "lib/cms/push-model.ts",
);
const now = new Date("2026-12-14T18:00:00Z");
const rows = [
  { created_at: "2026-12-13T22:30:00Z", source: "contact", status: "new" },
  {
    created_at: "2026-12-14T10:00:00Z",
    source: "calculator",
    status: "completed",
  },
  {
    created_at: "2026-12-10T10:00:00Z",
    source: "contact",
    status: "in_progress",
  },
  { created_at: "2026-11-01T10:00:00Z", source: "contact", status: "new" },
  { created_at: "2026-12-15T10:00:00Z", source: "contact", status: "new" },
  { created_at: "not-a-date", source: "contact", status: "new" },
];
const series = inquirySeries(rows, 7, now);
assert.equal(series.length, 7);
assert.equal(series[0].date, "2026-12-08");
assert.deepEqual(series.at(-1), {
  date: "2026-12-14",
  contact: 1,
  calculator: 1,
  total: 2,
});
assert.equal(
  series.reduce((n, p) => n + p.total, 0),
  3,
);
assert.equal(
  inquirySeries([], 30, now).every((p) => p.total === 0),
  true,
);
assert.throws(() => inquirySeries([], 300, now));
assert.equal(changedRecord('{"title":"old"}', { title: "new" }), true);
assert.equal(changedRecord('{"title":"old"}', { title: "old" }), false);
assert.equal(publicationLabel(false, "bg"), "Чернова");
for (const endpoint of [
  "https://fcm.googleapis.com/fcm/send/fixture",
  "https://updates.push.services.mozilla.com/wpush/v2/fixture",
  "https://web.push.apple.com/fixture",
  "https://abc.notify.windows.com/fixture",
])
  assert.equal(allowedPushEndpoint(endpoint), true, endpoint);
for (const endpoint of [
  "http://fcm.googleapis.com/x",
  "https://localhost/x",
  "https://127.0.0.1/x",
  "https://169.254.169.254/latest",
  "https://fcm.googleapis.com.evil.invalid/x",
  "https://evil.invalid/?host=fcm.googleapis.com",
  "https://fcm.googleapis.com:8443/x",
  "https://user:password@fcm.googleapis.com/x",
  "https://fcm.googleapis.com/x#fragment",
  "file:///etc/passwd",
])
  assert.equal(allowedPushEndpoint(endpoint), false, endpoint);
assert.equal(
  pushSubscriptionSchema.safeParse({
    endpoint: "https://fcm.googleapis.com/fcm/send/fixture",
    keys: { p256dh: "a".repeat(87), auth: "b".repeat(22) },
  }).success,
  true,
);
assert.equal(
  pushSubscriptionSchema.safeParse({
    endpoint: "https://fcm.googleapis.com/fcm/send/fixture",
    keys: { p256dh: "../secret", auth: "bad" },
  }).success,
  false,
);
const { GET: manifest } = load("app/admin/manifest.webmanifest/route.ts");
const m = await manifest().json();
assert.equal(m.start_url, "/admin");
assert.equal(m.scope, "/admin");
assert.equal(m.display, "standalone");
for (const icon of m.icons) assert.ok(fs.existsSync("public" + icon.src));
const { GET: worker } = load("app/admin/sw.js/route.ts");
const response = worker();
assert.equal(response.headers.get("Cache-Control"), "no-store");
assert.equal(response.headers.get("Service-Worker-Allowed"), "/admin");
const script = await response.text();
assert.ok(
  !script.includes("caches.") && !/addEventListener\(['"]fetch/.test(script),
  "Never offline-cache authenticated content",
);
assert.ok(script.includes("/api/admin/session"));
assert.ok(
  script.includes("subscription") || script.includes("getSubscription"),
);
assert.ok(!script.includes("email") && !script.includes("phone"));
console.log(
  "Admin experience: actual Sofia-day inquiry totals, empty/future/invalid records, dirty snapshots, RU/BG statuses, push gateway SSRF rejection, PWA manifest/icons and no-private-cache worker passed.",
);
