import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import { resolve, dirname } from "node:path";
import ts from "typescript";
const require = createRequire(import.meta.url),
  cache = new Map();
function load(file) {
  const path = resolve(file);
  if (cache.has(path)) return cache.get(path).exports;
  const loaded = { exports: {} };
  cache.set(path, loaded);
  const code = ts.transpileModule(fs.readFileSync(path, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  }).outputText;
  const r = (id) =>
    id.startsWith(".")
      ? load(resolve(dirname(path), id + ".ts"))
      : id.startsWith("@/")
        ? load(resolve(id.slice(2) + ".ts"))
        : require(id);
  new Function("require", "module", "exports", code)(r, loaded, loaded.exports);
  return loaded.exports;
}
const { validateConfiguration, defaultHomepage, csvCell, activePromotion } =
  load("lib/cms/management-model.ts");
const { pricing } = load("lib/gardenPricing.ts");
const { estimateGarden } = load("lib/gardenEstimate.ts");
assert.deepEqual(validateConfiguration("calculator", pricing), pricing);
assert.deepEqual(
  validateConfiguration("homepage", defaultHomepage),
  defaultHomepage,
);
const bad = structuredClone(pricing);
bad.rates.mowingStandard.amount = -1;
assert.throws(() => validateConfiguration("calculator", bad));
const invalid = structuredClone(pricing);
invalid.volumeRanges.meters.small = [20, 2];
assert.throws(() => validateConfiguration("calculator", invalid));
const a = structuredClone(pricing),
  b = structuredClone(pricing);
a.rates.mowingStandard.amount = 2;
b.rates.mowingStandard.amount = 3;
const input = {
  service: "mowing",
  variant: "mowingStandard",
  yardArea: "100",
  areaUnknown: false,
  quantity: "",
  volume: "unknown",
  gardenType: "",
  condition: "",
  frequency: "once",
  promo: false,
};
assert.equal(estimateGarden(input, a).total, 200);
assert.equal(estimateGarden(input, b).total, 300);
assert.equal(estimateGarden(input).total, 37);
assert.equal(pricing.rates.mowingStandard.amount, 0.37, "No global mutations");
assert.throws(() =>
  validateConfiguration("redirects", {
    rules: [{ from: "/admin", to: "/bg", permanent: true }],
  }),
);
assert.throws(() =>
  validateConfiguration("redirects", {
    rules: [
      { from: "/bg/a", to: "/bg/b", permanent: true },
      { from: "/bg/b", to: "/bg/a", permanent: true },
    ],
  }),
);
assert.throws(() =>
  validateConfiguration("homepage", {
    blocks: [{ ...defaultHomepage.blocks[0], image: "javascript:alert(1)" }],
  }),
);
assert.throws(() =>
  validateConfiguration("languages", {
    texts: { "__proto__.x": { bg: "bad", en: "bad" } },
  }),
);
assert.equal(csvCell('=HYPERLINK("evil")'), '"\'=HYPERLINK(""evil"")"');
assert.equal(csvCell("normal, value"), '"normal, value"');
const promo = validateConfiguration("promotions", {
  enabled: true,
  percent: 20,
  title: { bg: "Акция", en: "Offer" },
  description: { bg: "", en: "" },
  button: { bg: "", en: "" },
  image: "",
  href: "/bg/contact",
  start: "2026-01-01",
  end: "2026-02-01",
  pages: ["/bg"],
});
assert.equal(activePromotion(promo, "/bg", Date.parse("2026-01-10")), true);
assert.equal(activePromotion(promo, "/en", Date.parse("2026-01-10")), false);
assert.equal(activePromotion(promo, "/bg", Date.parse("2026-02-01")), false);
console.log(
  "CMS v2: exact tariff defaults, isolated price overrides, bounded rates/ranges, homepage/redirect safety, translation prototype rejection, CSV formula escaping and promotion expiry/page scope passed.",
);
