// Isolated DOM acceptance of the real components, with mocked API data only.
// No test-login switch or fixture route is shipped in the application.
import assert from "node:assert/strict";
import fs from "node:fs";
import { resolve, dirname } from "node:path";
import { createRequire } from "node:module";
import ts from "typescript";
import { JSDOM } from "jsdom";
import React, { act } from "react";

const require = createRequire(import.meta.url);
const dom = new JSDOM(
  '<!doctype html><html><body><div id="root"></div></body></html>',
  { url: "https://site.invalid/admin", pretendToBeVisual: true },
);
for (const name of [
  "window",
  "document",
  "navigator",
  "HTMLElement",
  "Element",
  "Event",
  "MouseEvent",
  "KeyboardEvent",
  "BeforeUnloadEvent",
  "HTMLInputElement",
  "HTMLSelectElement",
  "HTMLTextAreaElement",
])
  if (dom.window[name])
    Object.defineProperty(globalThis, name, {
      value: dom.window[name],
      configurable: true,
      writable: true,
    });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
globalThis.requestAnimationFrame = (fn) => setTimeout(fn, 0);
window.matchMedia = (query) => ({
  matches: query.includes("max-width"),
  addEventListener() {},
  removeEventListener() {},
});
let confirmAnswer = true,
  confirmCalls = 0;
window.confirm = globalThis.confirm = () => {
  confirmCalls++;
  return confirmAnswer;
};
const css = new Proxy({}, { get: (_target, key) => String(key) });
const cache = new Map();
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
    if (id.endsWith(".css")) return { __esModule: true, default: css };
    if (id === "next/link")
      return {
        __esModule: true,
        default: ({ children, ...props }) =>
          React.createElement("a", props, children),
      };
    if (id.startsWith("@/")) return local(id.slice(2));
    if (id.startsWith(".")) return local(resolve(dirname(path), id));
    return require(id);
  };
  const local = (p) => load(fs.existsSync(p + ".tsx") ? p + ".tsx" : p + ".ts");
  new Function("require", "module", "exports", code)(r, loaded, loaded.exports);
  return loaded.exports;
}
const { contentSchema } = load("lib/cms/model.ts");
const { defaultHomepage } = load("lib/cms/management-model.ts");
const docId = "00000000-0000-4000-8000-000000000011",
  mediaId = "00000000-0000-4000-8000-000000000012";
const documentRow = {
  id: docId,
  kind: "post",
  slug: "fixture-post",
  published: true,
  sort_order: 0,
  content_bg: contentSchema.parse({
    title: "Existing fixture article",
    body: ["Original body"],
  }),
  content_en: contentSchema.parse({}),
  seo_title_bg: "",
  seo_title_en: "",
  seo_description_bg: "",
  seo_description_en: "",
  cover_media_id: null,
};
const data = {
  documents: [documentRow],
  media: [
    {
      id: mediaId,
      kind: "image",
      source_path: "/images/gallery/ozelenyavane-gradina-sofia-01.jpg",
      storage_path: null,
      title_bg: "Fixture garden",
      title_en: "Fixture garden",
      description_bg: "",
      description_en: "",
      alt_bg: "",
      alt_en: "",
      published: true,
      featured_home: false,
      sort_order: 0,
      category_id: null,
      poster_path: null,
      width: 960,
      height: 1280,
    },
  ],
  categories: [],
  inquiries: [],
};
const state = {
  configurations: [
    {
      id: "00000000-0000-4000-8000-000000000013",
      key: "homepage",
      draft: structuredClone(defaultHomepage),
      published: null,
      revision: 1,
      updated_at: "2026-12-14T12:00:00Z",
    },
  ],
  albums: [],
  memberships: [],
  comments: [],
  versions: [],
  audit: [],
  trashMedia: [],
  trashDocuments: [],
};
const calls = [];
globalThis.fetch = async (url, init = {}) => {
  const u = new URL(url, "https://site.invalid");
  const action = u.pathname.split("/").at(-1);
  const body = init.body ? JSON.parse(init.body) : null;
  calls.push({ action, body, query: u.search });
  let value = {};
  if (action === "session") value = { email: "owner@example.invalid" };
  else if (action === "data") value = data;
  else if (action === "push")
    return Response.json({ error: "not configured" }, { status: 503 });
  else if (action === "manage") {
    if (body?.action === "configuration") {
      const row = state.configurations.find((c) => c.key === body.key);
      row.draft = body.value;
      row.revision++;
      if (body.publish) row.published = body.value;
    }
    value = state;
  } else if (action === "document-draft")
    value = { ...body.record, id: body.record.id || docId, published: false };
  else if (action === "save") value = { ...body.record };
  else if (action === "logout") value = { ok: true };
  return Response.json(structuredClone(value));
};
const { createRoot } = await import("react-dom/client");
const root = createRoot(document.getElementById("root"));
const { AdminPanel } = load("components/admin/AdminPanel.tsx");
async function settle() {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 15));
  });
}
async function click(button) {
  assert.ok(button, "Button exists");
  await act(async () => {
    button.dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true }),
    );
  });
  await settle();
}
function button(text, within = document) {
  return [...within.querySelectorAll("button")].find(
    (el) => el.textContent.trim() === text,
  );
}
async function nav(text) {
  const menu = document.querySelector('[aria-controls="cms-navigation"]');
  if (
    !menu.getAttribute("aria-expanded") ||
    menu.getAttribute("aria-expanded") === "false"
  )
    await click(menu);
  await click(button(text, document.querySelector("#cms-navigation")));
}
async function change(input, value) {
  await act(async () => {
    const prototype =
      input.tagName === "TEXTAREA"
        ? HTMLTextAreaElement.prototype
        : input.tagName === "SELECT"
          ? HTMLSelectElement.prototype
          : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(prototype, "value").set.call(input, value);
    input.dispatchEvent(
      new Event(input.tagName === "SELECT" ? "change" : "input", {
        bubbles: true,
      }),
    );
  });
  await settle();
}
try {
  await act(async () => {
    root.render(React.createElement(AdminPanel));
  });
  await settle();
  await settle();
  assert.ok(button("Загрузить фото"));
  assert.ok(button("Загрузить видео"));
  assert.ok(button("Создать статью"));
  assert.ok(button("Изменить цены"));
  assert.ok(button("Создать акцию"));
  assert.ok(document.body.textContent.includes("Пока нет сохранённых заявок"));
  const menu = document.querySelector('[aria-controls="cms-navigation"]');
  assert.equal(menu.getAttribute("aria-expanded"), "false");
  await click(menu);
  assert.equal(menu.getAttribute("aria-expanded"), "true");
  await act(async () =>
    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    ),
  );
  assert.equal(menu.getAttribute("aria-expanded"), "false");
  await nav("Галерея");
  await click(document.querySelector(".mediaPreviewButton"));
  assert.ok(document.querySelector(".mediaViewer [src]"));
  await click(button("Закрыть ×", document.querySelector(".mediaViewer")));
  assert.equal(document.querySelector(".mediaViewer"), null);
  await nav("Блог");
  await click(button("Редактировать"));
  const editor = document.querySelector("[data-cms-editor]");
  const title = [...editor.querySelectorAll("label")]
    .find((el) => el.textContent.startsWith("Заголовок"))
    .querySelector("input");
  await change(title, "Private UI draft");
  assert.ok(document.querySelector(".editorDock"));
  confirmAnswer = false;
  await click(button("Отмена", editor));
  assert.ok(document.querySelector("[data-cms-editor]"));
  assert.ok(confirmCalls > 0, "Warn before discarding editor");
  await click(button("Сохранить черновик", editor));
  const request = calls.find((c) => c.action === "document-draft");
  assert.ok(request);
  assert.equal(request.body.record.content_bg.title, "Private UI draft");
  assert.ok(
    document.querySelector("[data-cms-editor]"),
    "Draft save keeps editor open",
  );
  await click(
    button("Предпросмотр", document.querySelector("[data-cms-editor]")),
  );
  assert.ok(document.querySelector("[data-preview-dialog]"));
  await click(
    button("Телефон", document.querySelector("[data-preview-dialog]")),
  );
  assert.equal(
    document.querySelector(".documentPreview").style.maxWidth,
    "390px",
  );
  await click(
    button(
      "Назад к редактору ×",
      document.querySelector("[data-preview-dialog]"),
    ),
  );
  confirmAnswer = true;
  await click(button("Отмена", document.querySelector("[data-cms-editor]")));
  await nav("Главная страница");
  await settle();
  const firstDetail = [...document.querySelectorAll("details")].find(
    (el) => el.querySelector("summary")?.textContent === "Редактировать блок",
  );
  assert.ok(firstDetail);
  assert.ok(document.querySelector(".blockThumbnail"));
  const homeTitle = [...firstDetail.querySelectorAll("label")]
    .find((el) => el.textContent.startsWith("Български"))
    ?.querySelector("input,textarea");
  assert.ok(homeTitle);
  await change(homeTitle, "Draft homepage UI");
  confirmAnswer = false;
  await nav("Галерея");
  assert.ok(
    document.body.textContent.includes("Перетаскивайте блоки"),
    "Unsaved config cancels navigation",
  );
  await click(button("Сохранить черновик"));
  assert.ok(
    calls.some(
      (c) =>
        c.action === "manage" &&
        c.body?.action === "configuration" &&
        c.body.publish === false,
    ),
  );
  await click(button("Предпросмотр на сайте"));
  assert.ok(document.querySelector('iframe[src="/bg?cms-preview=homepage"]'));
  await click(
    button("Телефон", document.querySelector("[data-preview-dialog]")),
  );
  assert.equal(document.querySelector("iframe").style.width, "390px");
  await click(
    button("Закрыть ×", document.querySelector("[data-preview-dialog]")),
  );
  confirmAnswer = true;
  await nav("Настройки сайта");
  await settle();
  assert.ok(!document.body.textContent.includes("SUPABASE_SECRET_KEY"));
  assert.ok(button("Техническое обслуживание ↗"));
  console.log(
    "Real admin DOM fixture: overview actions/empty real graph, mobile drawer/Escape, fullscreen media, context record editor, unsaved cancel, private draft request, phone content preview, config draft guard and responsive homepage iframe passed. No production login or live database used.",
  );
} finally {
  await act(async () => root.unmount());
  dom.window.close();
}
