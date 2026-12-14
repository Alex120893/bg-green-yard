import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import ts from "typescript";
const require = createRequire(import.meta.url);
const source = ts.transpileModule(
  readFileSync("lib/cms/google-reports.ts", "utf8"),
  {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  },
).outputText;
const loaded = { exports: {} };
const scopedRequire = (id) =>
  id === "server-only"
    ? {}
    : id === "google-auth-library"
      ? {
          JWT: class {
            constructor(options) {
              assert.deepEqual(options.scopes, [
                "https://www.googleapis.com/auth/analytics.readonly",
                "https://www.googleapis.com/auth/webmasters.readonly",
              ]);
            }
            async getRequestHeaders() {
              return new Headers({ authorization: "Bearer fixture-token" });
            }
          },
        }
      : require(id);
new Function("require", "module", "exports", source)(
  scopedRequire,
  loaded,
  loaded.exports,
);
const { googleReports, reportRange } = loaded.exports;
const names = [
  "GOOGLE_SERVICE_ACCOUNT_EMAIL",
  "GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY",
  "GA4_PROPERTY_ID",
  "GSC_SITE_URL",
];
const saved = Object.fromEntries(names.map((k) => [k, process.env[k]]));
const originalFetch = globalThis.fetch;
try {
  for (const name of names) delete process.env[name];
  const unavailable = await googleReports("2026-01-01", "2026-01-07");
  assert.equal(unavailable.connected, false);
  assert.equal("overview" in unavailable, false, "No fake statistics");
  assert.equal(
    reportRange.safeParse({ start: "2026-02-30", end: "2026-03-01" }).success,
    false,
  );
  assert.equal(
    reportRange.safeParse({ start: "2026-01-10", end: "2026-01-01" }).success,
    false,
  );
  assert.equal(
    reportRange.safeParse({ start: "2024-01-01", end: "2026-01-01" }).success,
    false,
  );
  Object.assign(process.env, {
    GOOGLE_SERVICE_ACCOUNT_EMAIL: "fixture@example.invalid",
    GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY: "fixture-not-a-real-key",
    GA4_PROPERTY_ID: "123456",
    GSC_SITE_URL: "sc-domain:example.invalid",
  });
  const requests = [];
  globalThis.fetch = async (url, init) => {
    const body = JSON.parse(init.body);
    requests.push({ url, body });
    assert.equal(init.cache, "no-store");
    assert.equal(init.headers.Authorization, "Bearer fixture-token");
    if (url.includes("searchconsole"))
      return new Response(
        JSON.stringify({ error: "provider error with sensitive details" }),
        { status: 403, headers: { "Content-Type": "application/json" } },
      );
    return new Response(
      JSON.stringify({
        dimensionHeaders: body.dimensions,
        metricHeaders: body.metrics,
        rows: [],
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  };
  const report = await googleReports("2026-01-01", "2026-01-07");
  assert.equal(report.connected, true);
  assert.equal(report.search.error, "GOOGLE_HTTP_403");
  assert.ok(report.overview.data);
  assert.equal(requests.length, 5);
  assert.ok(
    requests.every(
      (r) =>
        r.url.startsWith("https://analyticsdata.googleapis.com/") ||
        r.url.startsWith("https://searchconsole.googleapis.com/"),
    ),
  );
  assert.ok(!JSON.stringify(report).includes("fixture-token"));
  assert.ok(!JSON.stringify(report).includes("sensitive details"));
  assert.equal(requests[0].body.dateRanges[0].startDate, "2026-01-01");
  assert.equal(requests[4].body.dataState, "final");
  assert.deepEqual(
    requests[3].body.dimensionFilter.filter.inListFilter.values,
    ["calculator_use", "generate_lead", "phone_click", "contact_click"],
  );
  console.log(
    "Google reports fixture: missing-access state, date validation, read-only scopes, exact provider endpoints/ranges, event filters, independent failure and secret-free errors passed. No live Google account queried.",
  );
} finally {
  globalThis.fetch = originalFetch;
  for (const name of names) {
    if (saved[name] === undefined) delete process.env[name];
    else process.env[name] = saved[name];
  }
}
