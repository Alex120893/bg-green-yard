import assert from "node:assert/strict";
import {
  contentSchema,
  documentSchema,
  safePath,
  mediaSchema,
} from "../lib/cms/model.ts";
assert.equal(safePath.safeParse("https://evil.example/x").success, false);
assert.equal(safePath.safeParse("//evil.example/x").success, false);
assert.equal(safePath.safeParse("javascript:alert(1)").success, false);
assert.equal(safePath.safeParse("/bg/contact").success, true);
assert.equal(
  safePath.safeParse("/media/00000000-0000-4000-8000-000000000001").success,
  true,
);
assert.equal(
  contentSchema.safeParse({ contact: { email: "bad" } }).success,
  false,
);
assert.equal(
  contentSchema.safeParse({ image: "data:text/html,evil" }).success,
  false,
);
assert.equal(
  documentSchema.safeParse({ kind: "user", slug: "x" }).success,
  false,
);
assert.equal(mediaSchema.safeParse({ published: true }).success, false);
const c = contentSchema.parse({ title: "A real title", role: "admin" });
assert.equal("role" in c, false);
assert.deepEqual(c.body, []);
assert.equal(
  documentSchema.safeParse({
    kind: "post",
    slug: "../escape",
    content_bg: {},
    content_en: {},
    published: false,
    sort_order: 0,
  }).success,
  false,
);
console.log(
  "CMS model validation: allowed local paths, unsafe URL rejection, required fields, defaults, unknown-field stripping passed.",
);
