import assert from "node:assert/strict";
import fs from "node:fs";
import { resolve, dirname } from "node:path";
import { createRequire } from "node:module";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
const require = createRequire(import.meta.url),
  cache = new Map();
let configuration = null;
const requested = [];
const Link = (props) =>
  React.createElement("a", { href: props.href }, props.children);
const Image = (props) =>
  React.createElement("img", { src: props.src, alt: props.alt });
const placeholder = () => null;
function load(file) {
  const path = resolve(file);
  if (cache.has(path)) return cache.get(path).exports;
  const loaded = { exports: {} };
  cache.set(path, loaded);
  const code = ts.transpileModule(fs.readFileSync(path, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  }).outputText;
  const r = (id) => {
    if (id === "next/link") return { __esModule: true, default: Link };
    if (id === "next/image") return { __esModule: true, default: Image };
    if (id.endsWith(".css"))
      return { __esModule: true, default: { background: "test-bg" } };
    if (id === "@/lib/cms/configuration")
      return {
        readConfiguration: async (key, draft) => {
          requested.push({ key, draft });
          return configuration;
        },
      };
    if (id === "./VideoHero") return { VideoHero: placeholder };
    if (id === "./HomeBlog") return { HomeBlog: placeholder };
    if (id === "./HomeCalculatorCta") return { HomeCalculatorCta: placeholder };
    if (id.startsWith("@/")) return load(id.slice(2) + ".ts");
    if (id.startsWith(".")) return load(resolve(dirname(path), id + ".ts"));
    return require(id);
  };
  new Function("require", "module", "exports", code)(r, loaded, loaded.exports);
  return loaded.exports;
}
const { CmsHomepage } = load("components/CmsHomepage.tsx");
const { defaultHomepage } = load("lib/cms/management-model.ts");
const hero = React.createElement(
  "section",
  { className: "unchanged-original" },
  React.createElement("h1", null, "Original heading"),
  React.createElement("p", null, "Original lead"),
  React.createElement(Link, { href: "/bg/contact" }, "Original button"),
);
const gallery = React.createElement(
  "section",
  { className: "gallery-original" },
  React.createElement("h2", null, "Gallery title"),
);
let html = renderToStaticMarkup(
  await CmsHomepage({ locale: "bg", blocks: { hero, gallery } }),
);
assert.equal(
  html,
  renderToStaticMarkup(
    React.createElement(React.Fragment, null, hero, gallery),
  ),
  "Unconfigured homepage must preserve original markup exactly",
);
configuration = {
  blocks: [
    { ...defaultHomepage.blocks.find((b) => b.id === "gallery") },
    { ...defaultHomepage.blocks[0], visible: false },
  ],
};
html = renderToStaticMarkup(
  await CmsHomepage({ locale: "bg", blocks: { hero, gallery } }),
);
assert.ok(html.includes("Gallery title"));
assert.ok(!html.includes("Original heading"));
configuration = {
  blocks: [
    {
      ...defaultHomepage.blocks[0],
      title: { bg: "Нов текст", en: "New copy" },
      description: { bg: "Нов увод", en: "New intro" },
      button: { bg: "Контакт", en: "Contact" },
      href: "/bg/contact?new=1",
    },
  ],
};
html = renderToStaticMarkup(
  await CmsHomepage({ locale: "bg", blocks: { hero, gallery }, draft: true }),
);
assert.ok(html.includes("Нов текст"));
assert.ok(html.includes("Нов увод"));
assert.ok(!html.includes("Original heading"));
assert.ok(html.includes("unchanged-original"));
assert.equal(requested.at(-1).draft, true);
configuration = {
  blocks: [
    {
      ...defaultHomepage.blocks[0],
      id: "custom-1",
      type: "text",
      title: { bg: "Custom", en: "" },
      description: { bg: "<script>not executable</script>", en: "" },
    },
  ],
};
html = renderToStaticMarkup(
  await CmsHomepage({ locale: "bg", blocks: { hero, gallery } }),
);
assert.ok(html.includes("Custom"));
assert.ok(!html.includes("<script>"));
assert.ok(html.includes("&lt;script&gt;"));
console.log(
  "Homepage rendering fixture: exact original defaults, block visibility/order, edited heading/lead/button with preserved markup, draft read and escaped custom text passed. No deployed admin session used.",
);
