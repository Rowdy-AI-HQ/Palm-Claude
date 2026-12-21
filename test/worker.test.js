import test from "node:test";
import assert from "node:assert/strict";
import { handleRequest, normalizeMessages } from "../worker/worker.js";
const req = (path, init) => new Request("https://palm.test" + path, init);
const post = (body) => ({ method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
test("health, version, app launch", async () => {
  const h = await (await handleRequest(req("/health"))).json();
  assert.equal(h.ok, true); assert.equal(h.status, "healthy");
  assert.match(h.appLaunch, /2026-12-25/);
  const v = await (await handleRequest(req("/version"))).json();
  assert.match(v.service, /Palm/);
});
test("root lists routes, leadership, launch", async () => {
  const d = await (await handleRequest(req("/"))).json();
  assert.ok(d.routes.includes("/chat")); assert.ok(d.routes.includes("/usage"));
  assert.equal(d.leadership.ceo, "Ji");
  assert.equal(d.leadership.boss, "Wally");
  assert.equal(d.leadership.manager, "Coding Bot");
  assert.match(d.upstream, /apiv2\.areturns13\.workers\.dev\/chat/);
  assert.match(d.appLaunch, /America\/Chicago/);
});
test("chat proxies to APIv2 as message+history with Palm identity", async () => {
  let seen;
  const fake = async (url, init) => { seen = { url, body: JSON.parse(init.body) };
    return new Response(JSON.stringify({ ok: true, reply: "Hello from APIv2", source: "APIv2" }), { headers: { "content-type": "application/json" } }); };
  const d = await (await handleRequest(req("/chat", post({ messages: [
    { role: "user", content: "earlier" }, { role: "assistant", content: "ok" }, { role: "user", content: "hi" }] })), {}, fake)).json();
  assert.equal(d.reply, "Hello from APIv2");
  assert.match(seen.url, /\/chat$/);
  assert.match(seen.body.message, /You are Palm/);
  assert.match(seen.body.message, /December 25, 2026/);
  assert.match(seen.body.message, /User: hi/);
  assert.deepEqual(seen.body.history.map((m) => m.content), ["earlier", "ok"]);
  assert.ok(d.usage.chats >= 1);
});
test("chat falls back locally when APIv2 fails", async () => {
  const fake = async () => { throw new Error("down"); };
  const d = await (await handleRequest(req("/chat", post({ message: "when does the app launch?" })), {}, fake)).json();
  assert.equal(d.ok, true); assert.equal(d.source, "local-fallback");
  assert.match(d.reply, /December 25, 2026/);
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
test("normalizeMessages handles message+history and messages", () => {
  assert.equal(normalizeMessages({ message: " hey " }).length, 1);
  assert.equal(normalizeMessages({ message: "hi", history: [{ role: "user", content: "a" }] }).length, 2);
  assert.equal(normalizeMessages({ messages: [{ role: "tool", content: "x" }] }).length, 0);
  assert.equal(normalizeMessages({}).length, 0);
});
