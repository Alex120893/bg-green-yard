import assert from "node:assert/strict";
import fs from "node:fs";
import ts from "typescript";
import { JSDOM } from "jsdom";
const dom = new JSDOM("<!doctype html>");
globalThis.document = dom.window.document;
globalThis.HTMLVideoElement = dom.window.HTMLVideoElement;
const source = ts.transpileModule(
  fs.readFileSync("lib/gallery-video-lightbox.ts", "utf8"),
  {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  },
).outputText;
const loaded = { exports: {} };
new Function("module", "exports", source)(loaded, loaded.exports);
const filters = {},
  events = {};
const box = {
  addFilter: (key, fn) => (filters[key] = fn),
  on: (key, fn) => (events[key] = fn),
  pswp: { element: document.body },
};
loaded.exports.configureVideoLightbox(box, "Video label");
const photo = { src: "/photo.jpg" };
assert.equal(filters.itemData(photo), photo);
assert.equal(photo.type, undefined);
const a = document.createElement("a");
a.dataset.galleryVideoSrc = "/clip.mp4";
a.dataset.galleryVideoPoster = "/cover.jpg";
const data = filters.itemData({ element: a });
assert.equal(data.type, "video");
assert.equal(data.videoSrc, "/clip.mp4");
assert.equal(data.w, 1600);
assert.equal(data.h, 900);
let prevented = false;
const content = { data };
events.contentLoad({
  content,
  preventDefault() {
    prevented = true;
  },
});
assert.ok(prevented);
const video = content.element.querySelector("video");
assert.ok(video);
assert.equal(video.getAttribute("src"), "/clip.mp4");
assert.equal(video.poster, "/cover.jpg");
assert.equal(video.preload, "none");
assert.equal(video.controls, true);
assert.equal(video.playsInline, true);
assert.equal(video.autoplay, false);
assert.equal(video.style.objectFit, "contain");
let pauses = 0,
  loads = 0;
video.pause = () => pauses++;
video.load = () => loads++;
document.body.append(content.element);
events.contentDeactivate({ content });
events.contentRemove({ content });
events.close();
assert.equal(pauses, 3);
events.contentDestroy({ content });
assert.equal(pauses, 4);
assert.equal(loads, 1);
assert.equal(video.hasAttribute("src"), false);
assert.equal(filters.preventPointerEvent(true, { target: video }), false);
assert.equal(filters.preventPointerEvent(true, { target: a }), true);
let touched = false;
events.contentLoad({
  content: { data: { type: "image" } },
  preventDefault() {
    touched = true;
  },
});
assert.equal(touched, false, "Photo loading/zoom remains native");
dom.window.close();
console.log(
  "Mixed lightbox: photo path unchanged, native video element/poster/controls, no autoplay/preload, pause on navigation/close, source cleanup and control interaction passed.",
);
