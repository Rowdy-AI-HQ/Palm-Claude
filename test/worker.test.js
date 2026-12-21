import test from "node:test";
import assert from "node:assert/strict";
import { handleRequest, normalizeMessages } from "../worker/worker.js";

const req = (path, init) => new Request("https://palm.test" + path, init);
const post = (body) => ({ method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

test("health and version", async () => {
  const h = await (await handleRequest(req("/health"))).json();
  assert.equal(h.ok, true); assert.equal(h.status, "healthy");
  const v = await (await handleRequest(req("/version"))).json();
  assert.match(v.service, /Palm/);
});
test("root lists chat and usage routes and leadership", async () => {
  const d = await (await handleRequest(req("/"))).json();
  assert.ok(d.routes.includes("/chat")); assert.ok(d.routes.includes("/usage"));
  assert.equal(d.leadership.ceo, "Ji");
  assert.equal(d.leadership.boss, "Wally");
  assert.equal(d.leadership.manager, "Coding Bot");
  assert.match(d.upstream, /apiv2\.areturns13\.workers\.dev\/chat/);
});
test("chat proxies to APIv2 with Palm system prompt", async () => {
  let seen;
  const fake = async (url, init) => { seen = { url, body: JSON.parse(init.body) };
    return new Response(JSON.stringify({ ok: true, reply: "Hello from APIv2", source: "provider" }), { headers: { "content-type": "application/json" } }); };
  const d = await (await handleRequest(req("/chat", post({ message: "hi" })), {}, fake)).json();
  assert.equal(d.reply, "Hello from APIv2");
  assert.match(seen.url, /\/chat$/);
  assert.equal(seen.body.messages[0].role, "system");
  assert.match(seen.body.messages[0].content, /You are Palm/);
  assert.equal(seen.body.messages[1].content, "hi");
  assert.ok(d.usage.chats >= 1);
});
test("chat falls back locally when APIv2 fails", async () => {
  const fake = async () => { throw new Error("down"); };
  const d = await (await handleRequest(req("/chat", post({ messages: [{ role: "user", content: "hello" }] })), {}, fake)).json();
  assert.equal(d.ok, true); assert.equal(d.source, "local-fallback");
  assert.match(d.reply, /Palm/);
});
test("chat validates input", async () => {
  assert.equal((await handleRequest(req("/chat", post({})))).status, 400);
  assert.equal((await handleRequest(req("/chat"))).status, 405);
});
test("usage reports counters and token estimates", async () => {
  const d = await (await handleRequest(req("/usage"))).json();
  assert.equal(d.ok, true);
  assert.equal(typeof d.usage.requests, "number");
  assert.equal(typeof d.usage.estimatedTotalTokens, "number");
});
test("CORS preflight and 404", async () => {
  const o = await handleRequest(req("/chat", { method: "OPTIONS" }));
  assert.equal(o.status, 204);
  assert.equal(o.headers.get("access-control-allow-origin"), "*");
  assert.equal((await handleRequest(req("/nope"))).status, 404);
});
test("normalizeMessages trims roles and caps length", () => {
  assert.deepEqual(normalizeMessages({ message: " hey " }).length, 1);
  assert.equal(normalizeMessages({ messages: [{ role: "tool", content: "x" }] }).length, 0);
  assert.equal(normalizeMessages({}).length, 0);
});
