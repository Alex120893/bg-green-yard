import assert from "node:assert/strict";
import { createVideoPoster, posterTime } from "../lib/cms/video-poster.ts";
assert.equal(posterTime(20), 1);
assert.equal(posterTime(0.2), 0.1);
for (const duration of [0, -1, Infinity, NaN])
  assert.throws(() => posterTime(duration));
let mode = "ok",
  video,
  canvas,
  draws = 0;
globalThis.window = { setTimeout };
globalThis.document = {
  createElement(tag) {
    if (tag === "video") {
      video = {
        duration: 10,
        videoWidth: 1920,
        videoHeight: 1080,
        pause() {},
        removeAttribute() {
          this.src = "";
        },
        load() {
          if (this.src)
            queueMicrotask(() =>
              mode === "codec" ? this.onerror?.() : this.onloadedmetadata?.(),
            );
        },
        set currentTime(time) {
          assert.equal(time, 1);
          queueMicrotask(() => this.onseeked?.());
        },
      };
      return video;
    }
    if (tag === "canvas") {
      canvas = {
        getContext() {
          return {
            drawImage(v, x, y, w, h) {
              assert.equal(v, video);
              assert.equal(w, 1000);
              assert.equal(h, 563);
              draws++;
              if (mode === "security") throw new Error("tainted");
            },
          };
        },
        toBlob(callback, type, quality) {
          assert.equal(type, "image/webp");
          assert.equal(quality, 0.82);
          callback(
            mode === "empty" ? null : new Blob(["real frame"], { type }),
          );
        },
      };
      return canvas;
    }
    throw new Error(tag);
  },
};
const blob = await createVideoPoster("blob:local-video");
assert.equal(blob.type, "image/webp");
assert.equal(draws, 1);
assert.equal(canvas.width, 1000);
assert.equal(canvas.height, 563);
assert.equal(video.src, "");
assert.equal(video.onseeked, null);
for (const scenario of ["codec", "security", "empty"]) {
  mode = scenario;
  await assert.rejects(createVideoPoster("blob:local-video"));
  assert.equal(video.src, "");
}
console.log(
  "Video poster: bounded seek, real-frame draw, aspect preservation, WebP export, codec/canvas failures and cleanup passed. Physical browser decoding remains unverified.",
);
