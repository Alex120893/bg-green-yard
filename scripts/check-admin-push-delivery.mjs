import assert from "node:assert/strict";
import fs from "node:fs";
import ts from "typescript";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
let rpcCalls = 0;
const sent = [],
  deleted = [];
const source = ts.transpileModule(fs.readFileSync("lib/cms/push.ts", "utf8"), {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
    esModuleInterop: true,
  },
}).outputText;
const modelCode = ts.transpileModule(
  fs.readFileSync("lib/cms/push-model.ts", "utf8"),
  {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  },
).outputText;
const model = { exports: {} };
new Function("require", "module", "exports", modelCode)(
  require,
  model,
  model.exports,
);
const db = {
  rpc: async (name) => {
    rpcCalls++;
    assert.equal(name, "cms_active_push_targets");
    return {
      data: [
        {
          id: "valid",
          endpoint: "https://fcm.googleapis.com/fcm/send/valid",
          p256dh: "fixture",
          auth: "fixture",
        },
        {
          id: "expired",
          endpoint: "https://web.push.apple.com/expired",
          p256dh: "fixture",
          auth: "fixture",
        },
        {
          id: "forbidden",
          endpoint: "https://127.0.0.1/private",
          p256dh: "fixture",
          auth: "fixture",
        },
      ],
      error: null,
    };
  },
  from: (table) => ({
    delete: () => ({
      eq: async (key, value) => {
        assert.equal(table, "cms_push_subscriptions");
        assert.equal(key, "id");
        deleted.push(value);
        return { error: null };
      },
    }),
  }),
};
const loaded = { exports: {} };
const r = (id) =>
  id === "server-only"
    ? {}
    : id === "web-push"
      ? {
          sendNotification: async (subscription, payload, options) => {
            sent.push({ subscription, payload, options });
            if (subscription.endpoint.endsWith("/expired"))
              throw { statusCode: 410 };
          },
        }
      : id === "./server"
        ? { systemClient: () => db }
        : id === "./push-model"
          ? model.exports
          : require(id);
new Function("require", "module", "exports", source)(r, loaded, loaded.exports);
const names = [
  "ADMIN_PUSH_PUBLIC_KEY",
  "ADMIN_PUSH_PRIVATE_KEY",
  "ADMIN_PUSH_SUBJECT",
];
const saved = Object.fromEntries(names.map((n) => [n, process.env[n]]));
try {
  for (const n of names) delete process.env[n];
  await loaded.exports.deliverInquiryPush();
  assert.equal(rpcCalls, 0);
  process.env.ADMIN_PUSH_PUBLIC_KEY = "fixture-public";
  process.env.ADMIN_PUSH_PRIVATE_KEY = "fixture-private";
  process.env.ADMIN_PUSH_SUBJECT = "mailto:owner@example.invalid";
  await loaded.exports.deliverInquiryPush();
  assert.equal(rpcCalls, 1);
  assert.equal(sent.length, 2);
  assert.deepEqual(deleted, ["expired"]);
  for (const record of sent) {
    assert.equal(record.payload, '{"type":"inquiry"}');
    assert.equal(record.options.TTL, 3600);
    assert.equal(record.options.timeout, 10000);
    assert.equal(
      record.options.vapidDetails.subject,
      "mailto:owner@example.invalid",
    );
  }
  assert.ok(!sent.some((s) => s.subscription.endpoint.includes("127.0.0.1")));
  console.log(
    "Push delivery fixture: unconfigured no-op, current-admin RPC, allowed gateways only, no customer PII, bounded options and expired subscription cleanup passed. No live push sent.",
  );
} finally {
  for (const n of names) {
    if (saved[n] === undefined) delete process.env[n];
    else process.env[n] = saved[n];
  }
}
