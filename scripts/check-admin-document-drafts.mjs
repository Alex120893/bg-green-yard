import assert from "node:assert/strict";
import fs from "node:fs";
import ts from "typescript";
import { resolve, dirname } from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url),
  cache = new Map();
let authorized = true;
const records = [];
class Query {
  constructor(table) {
    this.table = table;
    this.filters = [];
    this.mode = "read";
    this.one = false;
  }
  select() {
    return this;
  }
  eq(key, value) {
    this.filters.push((r) =>
      key.includes("->>")
        ? r[key.split("->>")[0]]?.[key.split("->>")[1]] === value
        : r[key] === value,
    );
    return this;
  }
  single() {
    this.one = true;
    return this;
  }
  maybeSingle() {
    this.one = true;
    return this;
  }
  insert(row) {
    this.mode = "insert";
    this.row = row;
    return this;
  }
  update(row) {
    this.mode = "update";
    this.row = row;
    return this;
  }
  delete() {
    this.mode = "delete";
    return this;
  }
  then(resolve, reject) {
    return Promise.resolve()
      .then(() => {
        assert.equal(this.table, "cms_documents");
        if (this.mode === "insert") {
          const row = { id: crypto.randomUUID(), ...structuredClone(this.row) };
          if (!row.id) row.id = crypto.randomUUID();
          records.push(row);
          return {
            data: this.one ? structuredClone(row) : [structuredClone(row)],
            error: null,
          };
        }
        const found = records.filter((r) => this.filters.every((fn) => fn(r)));
        if (this.mode === "update")
          found.forEach((r) => Object.assign(r, structuredClone(this.row)));
        if (this.mode === "delete")
          for (const row of found) records.splice(records.indexOf(row), 1);
        return {
          data: this.one
            ? structuredClone(found[0] || null)
            : structuredClone(found),
          error: null,
        };
      })
      .then(resolve, reject);
  }
}
const db = { from: (table) => new Query(table) };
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
      };
    if (id === "@/lib/cms/audit") return { recordAdminEvent: async () => {} };
    if (id === "@/lib/cms/seed")
      return {
        seedCms: async () => {
          throw new Error("Not part of this test");
        },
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
const { documentSchema } = load("lib/cms/model.ts");
const { POST } = load("app/api/admin/[action]/route.ts");
async function action(name, body, origin = "https://site.invalid") {
  return POST(
    new Request("https://site.invalid/api/admin/" + name, {
      method: "POST",
      headers: { origin, "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ action: name }) },
  );
}
const id = "00000000-0000-4000-8000-000000000011";
const original = documentSchema.parse({
  id,
  kind: "post",
  slug: "existing-post",
  published: true,
  sort_order: 0,
  content_bg: { title: "Live title", body: ["Live text"] },
  content_en: {},
});
records.push(structuredClone(original));
let draft = {
  ...original,
  content_bg: {
    ...original.content_bg,
    title: "Private title",
    body: ["Private text"],
  },
};
let response = await action("document-draft", { record: draft });
assert.equal(response.status, 200);
let saved = await response.json();
assert.equal(saved.id, id);
assert.equal(saved.slug, "existing-post");
assert.equal(saved.published, false);
assert.equal(records[0].published, true);
assert.equal(records[0].content_bg.title, "Live title");
assert.equal(records.length, 2);
assert.equal(records[1].content_bg.adminDraftOf, id);
response = await action("document-draft", {
  record: {
    ...draft,
    content_bg: { ...draft.content_bg, title: "Private v2" },
  },
});
assert.equal(response.status, 200);
assert.equal(records.length, 2);
assert.equal(records[1].content_bg.title, "Private v2");
assert.equal(records[0].content_bg.title, "Live title");
response = await action("save", {
  table: "documents",
  record: { ...draft, published: true },
});
assert.equal(response.status, 200);
assert.equal(records[0].content_bg.title, "Private title");
assert.equal(records[0].published, true);
assert.equal(records.length, 1, "Only generated working copy is cleaned up");
response = await action("document-draft", {
  record: { ...original, id: undefined, slug: "new-post", published: false },
});
assert.equal(response.status, 200);
saved = await response.json();
assert.notEqual(saved.id, id);
assert.equal(saved.published, false);
response = await action("document-draft", {
  record: {
    ...saved,
    content_bg: { ...saved.content_bg, title: "Edited new draft" },
  },
});
assert.equal(response.status, 200);
assert.equal(records.length, 2);
authorized = false;
response = await action("document-draft", { record: draft });
assert.equal(response.status, 401);
authorized = true;
response = await action(
  "document-draft",
  { record: draft },
  "https://evil.invalid",
);
assert.equal(response.status, 403);
console.log(
  "Document draft API fixture: live body/publication preserved, reusable private working copy, new draft, explicit publication cleanup, auth and CSRF passed without live data writes.",
);
