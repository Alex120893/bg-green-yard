import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve, dirname } from "node:path";
import ts from "typescript";
import { createClient } from "@supabase/supabase-js";

// Execute the real server-only importer locally without an Auth session or
// network. Keep the real Supabase query builder and validate its HTTP payloads.
const require = createRequire(import.meta.url);
const cache = new Map();
function load(file) {
  const path = resolve(file);
  if (cache.has(path)) return cache.get(path).exports;
  const loaded = { exports: {} };
  cache.set(path, loaded);
  const code = ts.transpileModule(readFileSync(path, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  }).outputText;
  const localRequire = (id) => {
    if (id === "server-only") return {};
    if (path.endsWith("/cms/seed.ts") && id === "./server")
      return {
        requireAdmin: () => {
          throw new Error("Test must not bypass the authenticated entry point");
        },
      };
    if (id.startsWith("@/")) return load(resolve(id.slice(2) + ".ts"));
    if (id.startsWith(".")) return load(resolve(dirname(path), id + ".ts"));
    return require(id);
  };
  new Function("require", "module", "exports", code)(
    localRequire,
    loaded,
    loaded.exports,
  );
  return loaded.exports;
}
const { importExistingContent } = load("lib/cms/seed.ts");
const { galleryPhotos } = load("lib/gallery.ts");
const { posts } = load("lib/seo-pages.ts");
const categories = [
  "landscaping",
  "maintenance",
  "irrigation",
  "lighting",
  "snow",
  "before-after",
].map((slug, i) => ({ slug, id: `category-${i}` }));
let state;
const writes = [];
function reply(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
const db = createClient("https://test.supabase.co", "test-placeholder", {
  global: {
    fetch: async (url, init) => {
      const table = new URL(url).pathname.split("/").at(-1);
      if (init.method === "GET") return reply(state[table]);
      assert.equal(init.method, "POST");
      const rows = JSON.parse(init.body);
      const columns = new Set(rows.flatMap((r) => Object.keys(r)));
      const defaultMissing = init.headers
        .get("Prefer")
        ?.includes("missing=default");
      // PostgREST expands a bulk insert to its union of columns. Absent fields
      // become NULL unless missing=default is requested.
      if (
        table === "cms_media" &&
        columns.has("featured_home") &&
        !defaultMissing &&
        rows.some((r) => r.featured_home == null)
      )
        return reply({ code: "23502", message: "featured_home NOT NULL" }, 400);
      writes.push({ table, rows });
      state[table].push(...rows);
      return new Response(null, { status: 201 });
    },
  },
});
// Reproduce the original bug with the installed SDK and the same batch shape.
state = { cms_categories: categories, cms_media: [], cms_documents: [] };
const old = await db.from("cms_media").insert([
  { kind: "image", source_path: "/photo.jpg", featured_home: true },
  { kind: "video", source_path: "/video.mp4" },
]);
assert.equal(old.error.code, "23502");
// Fresh import must persist the entire existing library and all document kinds.
const first = await importExistingContent(db);
assert.equal(first.photos, galleryPhotos.length);
assert.equal(first.videos, 8);
assert.equal(first.documents, posts.length + 5);
assert.equal(state.cms_media.filter((m) => m.featured_home === true).length, 6);
assert.ok(
  state.cms_media
    .filter((m) => m.kind === "video")
    .every((m) => m.featured_home === false),
);
assert.equal(
  state.cms_documents.filter((d) => d.kind === "post").length,
  posts.length,
);
assert.equal(state.cms_documents.filter((d) => d.kind === "service").length, 4);
assert.equal(
  state.cms_documents.filter((d) => d.kind === "settings").length,
  1,
);
const snapshot = JSON.stringify(state);
const writeCount = writes.length;
assert.deepEqual(await importExistingContent(db), {
  photos: 0,
  videos: 0,
  documents: 0,
});
assert.equal(JSON.stringify(state), snapshot);
assert.equal(writes.length, writeCount);
// Recover from a partially completed earlier run without renumbering or
// overwriting existing titles, homepage flags, or editorial order.
const original = structuredClone(state);
const photo = original.cms_media.find((m) => m.kind === "image");
const preserved = {
  ...photo,
  title_bg: "Owner edit",
  sort_order: 900,
  featured_home: false,
};
const post = {
  ...original.cms_documents.find((d) => d.kind === "post"),
  sort_order: 800,
};
state = {
  cms_categories: categories,
  cms_media: [preserved],
  cms_documents: [post],
};
const retry = await importExistingContent(db);
assert.equal(retry.photos, galleryPhotos.length - 1);
assert.equal(retry.videos, 8);
assert.deepEqual(state.cms_media[0], preserved);
assert.deepEqual(state.cms_documents[0], post);
for (const row of state.cms_media.slice(1)) {
  const expected = original.cms_media.find(
    (m) => m.source_path === row.source_path,
  );
  assert.equal(row.sort_order, expected.sort_order);
  assert.equal(row.featured_home, expected.featured_home);
}
for (const row of state.cms_documents.slice(1)) {
  const expected = original.cms_documents.find(
    (d) => d.kind === row.kind && d.slug === row.slug,
  );
  assert.equal(row.sort_order, expected.sort_order);
}
console.log(
  "CMS import: reproduced 23502; fresh photo/video/document import, safe no-op repeat, partial recovery and preservation of owner edits passed with real Supabase SDK transport. Live authenticated verification still required.",
);
