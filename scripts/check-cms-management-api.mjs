import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import { resolve, dirname } from "node:path";
import ts from "typescript";
const require = createRequire(import.meta.url);
let authorized = true;
let store = {
  cms_configurations: [],
  cms_media: [
    {
      id: "00000000-0000-4000-8000-000000000010",
      published: true,
      deleted_at: null,
    },
  ],
  cms_documents: [],
  cms_albums: [],
  cms_inquiry_comments: [],
  cms_album_media: [],
  cms_versions: [],
  cms_audit_log: [],
  cms_inquiries: [],
};
const clone = (v) => structuredClone(v);
class Query {
  constructor(table) {
    this.table = table;
    this.filters = [];
    this.mode = "read";
    this.singleValue = false;
  }
  select() {
    return this;
  }
  order() {
    return this;
  }
  range() {
    return this;
  }
  eq(k, v) {
    this.filters.push((r) => r[k] === v);
    return this;
  }
  in(k, ids) {
    this.filters.push((r) => ids.includes(r[k]));
    return this;
  }
  not(k) {
    this.filters.push((r) => r[k] != null);
    return this;
  }
  maybeSingle() {
    this.singleValue = true;
    return this;
  }
  single() {
    this.singleValue = true;
    return this;
  }
  insert(row) {
    this.mode = "insert";
    this.patch = row;
    return this;
  }
  upsert(rows) {
    this.mode = "insert";
    this.patch = rows;
    return this;
  }
  update(row) {
    this.mode = "update";
    this.patch = row;
    return this;
  }
  then(resolve, reject) {
    return Promise.resolve()
      .then(() => {
        let rows = store[this.table] || [];
        if (this.mode === "insert") {
          const newRows = (
            Array.isArray(this.patch) ? this.patch : [this.patch]
          ).map((r) => ({
            id: crypto.randomUUID(),
            revision: 1,
            published: null,
            ...clone(r),
          }));
          rows.push(...newRows);
          store[this.table] = rows;
          return {
            data: this.singleValue ? clone(newRows[0]) : clone(newRows),
            error: null,
          };
        }
        const found = rows.filter((r) => this.filters.every((f) => f(r)));
        if (this.mode === "update")
          for (const row of found) {
            Object.assign(row, clone(this.patch));
            if (this.table === "cms_configurations") row.revision++;
          }
        return {
          data: this.singleValue ? clone(found[0] || null) : clone(found),
          error: null,
        };
      })
      .then(resolve, reject);
  }
}
const db = { from: (table) => new Query(table) };
const cache = new Map();
function load(file) {
  const path = resolve(file);
  if (cache.has(path)) return cache.get(path).exports;
  const loaded = { exports: {} };
  cache.set(path, loaded);
  const source = ts.transpileModule(fs.readFileSync(path, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  }).outputText;
  const r = (id) => {
    if (id === "server-only") return {};
    if (id === "@/lib/cms/audit") return { recordAdminEvent: async () => {} };
    if (id === "@/lib/cms/server")
      return {
        requireAdmin: async () => {
          if (!authorized) throw new Error("UNAUTHORIZED");
          return { db, user: { id: "00000000-0000-4000-8000-000000000001" } };
        },
        checkOrigin: (req) => {
          if (req.headers.get("origin") !== "https://site.invalid")
            throw new Error("INVALID_ORIGIN");
        },
        systemClient: () => db,
      };
    if (id === "@/lib/cms/google-reports")
      return {
        googleReports: async () => ({ connected: false }),
        reportRange: { parse: (v) => v },
      };
    if (id.startsWith("@/")) return load(id.slice(2) + ".ts");
    if (id.startsWith(".")) return load(resolve(dirname(path), id + ".ts"));
    return require(id);
  };
  new Function("require", "module", "exports", source)(
    r,
    loaded,
    loaded.exports,
  );
  return loaded.exports;
}
const { GET, POST } = load("app/api/admin/manage/route.ts");
const post = async (body) =>
  POST(
    new Request("https://site.invalid/api/admin/manage", {
      method: "POST",
      headers: {
        origin: "https://site.invalid",
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
    }),
  );
let response = await post({
  action: "configuration",
  key: "homepage",
  revision: null,
  publish: false,
  value: load("lib/cms/management-model.ts").defaultHomepage,
});
assert.equal(response.status, 200);
let row = await response.json();
assert.equal(row.published, null);
assert.equal(row.revision, 1);
response = await post({
  action: "configuration",
  key: "homepage",
  revision: 1,
  publish: true,
  value: { blocks: [] },
});
assert.equal(response.status, 200);
row = await response.json();
assert.deepEqual(row.published, { blocks: [] });
assert.equal(row.revision, 2);
response = await post({
  action: "configuration",
  key: "homepage",
  revision: 1,
  publish: true,
  value: { blocks: [] },
});
assert.equal(response.status, 409);
response = await post({
  action: "configuration",
  key: "appearance",
  revision: null,
  publish: true,
  value: {
    brand: "url(javascript:bad)",
    background: "#ffffff",
    season: "auto",
    logo: "",
  },
});
assert.equal(response.status, 400);
const mediaId = store.cms_media[0].id;
response = await post({ action: "bulk", operation: "trash", ids: [mediaId] });
assert.equal(response.status, 200);
assert.ok(store.cms_media[0].deleted_at);
assert.equal(store.cms_media[0].published, true);
assert.equal(store.cms_media.length, 1);
response = await post({
  action: "trash",
  table: "cms_media",
  id: mediaId,
  restore: true,
});
assert.equal(response.status, 200);
assert.equal(store.cms_media[0].deleted_at, null);
response = await post({
  action: "trash",
  table: "auth.users",
  id: mediaId,
  restore: false,
});
assert.equal(response.status, 400);
response = await post({
  action: "comment",
  inquiryId: mediaId,
  body: "Owner note",
  author_id: "attacker",
});
assert.equal(response.status, 200);
assert.equal(
  store.cms_inquiry_comments[0].author_id,
  "00000000-0000-4000-8000-000000000001",
);
const id = "00000000-0000-4000-8000-000000000099";
store.cms_versions.push({
  id,
  entity_table: "cms_configurations",
  entity_id: row.id,
  snapshot: {
    key: "homepage",
    draft: {
      blocks: [load("lib/cms/management-model.ts").defaultHomepage.blocks[0]],
    },
  },
});
response = await post({ action: "version", id });
assert.equal(response.status, 200);
assert.equal(store.cms_configurations[0].draft.blocks.length, 1);
assert.equal(
  store.cms_configurations[0].published.blocks.length,
  0,
  "Restore must not publish",
);
authorized = false;
response = await post({ action: "bulk", operation: "trash", ids: [mediaId] });
assert.equal(response.status, 401);
assert.equal(
  (await GET(new Request("https://site.invalid/api/admin/manage"))).status,
  401,
);
authorized = true;
response = await POST(
  new Request("https://site.invalid/api/admin/manage", {
    method: "POST",
    headers: { origin: "https://evil.invalid" },
    body: "{}",
  }),
);
assert.equal(response.status, 403);
console.log(
  "CMS management API fixture: auth/CSRF, draft vs publish, optimistic conflict, validation, recoverable trash, forbidden table rejection, trusted comment author and draft-only config version restore passed. No live database writes.",
);
