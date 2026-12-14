import assert from "node:assert/strict";
import { prepareUpload, sendUpload } from "../lib/cms/upload.ts";
const file = new Blob(["original image bytes"], { type: "image/jpeg" });
const prepared = await prepareUpload(file);
assert.notEqual(prepared, file);
assert.equal(prepared.type, file.type);
assert.deepEqual(await prepared.arrayBuffer(), await file.arrayBuffer());
await assert.rejects(
  prepareUpload({
    size: 12,
    type: "image/jpeg",
    arrayBuffer: async () => {
      throw new Error("provider URI unavailable");
    },
  }),
  /READ:/,
);
await assert.rejects(
  prepareUpload({
    size: 12,
    type: "image/jpeg",
    arrayBuffer: async () => new ArrayBuffer(2),
  }),
  /READ:/,
);
await assert.rejects(prepareUpload(new Blob([])), /пустой/);
await assert.rejects(prepareUpload({ size: 51 * 1024 * 1024 }), /50 МБ/);
let mode = "ok",
  count = 0;
const progress = [];
class FakeXHR {
  upload = {};
  status = 0;
  open(method, url) {
    assert.equal(method, "PUT");
    assert.equal(url, "https://storage.invalid/signed-secret");
  }
  setRequestHeader(name, value) {
    assert.equal(name, "Content-Type");
    assert.equal(value, "image/jpeg");
  }
  send(body) {
    count++;
    assert.equal(body, prepared);
    this.upload.onprogress({ lengthComputable: true, loaded: 50, total: 100 });
    if (mode === "send") throw new Error("sensitive url");
    queueMicrotask(() => {
      if (mode === "ok") {
        this.status = 200;
        this.onload();
      } else if (mode === "http") {
        this.status = 403;
        this.onload();
      } else this["on" + mode]();
    });
  }
}
globalThis.XMLHttpRequest = FakeXHR;
await sendUpload("https://storage.invalid/signed-secret", prepared, (p) =>
  progress.push(p),
);
assert.deepEqual(progress, [50]);
for (const [scenario, error] of [
  ["http", "STORAGE_HTTP_403"],
  ["error", "STORAGE_NETWORK"],
  ["timeout", "STORAGE_TIMEOUT"],
  ["abort", "STORAGE_ABORT"],
  ["send", "STORAGE_SEND"],
]) {
  mode = scenario;
  const before = count;
  await assert.rejects(
    sendUpload("https://storage.invalid/signed-secret", prepared, () => {}),
    (e) => e.message.includes(error) && !e.message.includes("signed-secret"),
  );
  assert.equal(count, before + 1, "Do not blindly retry unknown writes");
}
console.log(
  "CMS upload: independent bytes/type, provider read failure, incomplete/empty/large files, progress, success and safe HTTP/network/timeout/abort/send errors passed. Physical Android upload remains unverified.",
);
