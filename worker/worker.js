// Palm - Rowdy AI's original Claude-style assistant server.
// Own Cloudflare Worker. Fronts APIv2 (POST /chat {message, history})
// and adds Palm identity, validation, usage counting, graceful fallback.
// Not affiliated with Anthropic; no Anthropic branding or code is used.
export const SERVICE = "Palm (Palm-Claude)";
export const VERSION = "1.1.0";
export const APP_LAUNCH = "2026-12-25T00:00:00 America/Chicago";
export const DEFAULT_API = "https://apiv2.areturns13.workers.dev";
const SYSTEM =
  "You are Palm, a warm, clear, thoughtful AI assistant built by Rowdy AI " +
  "(CEO Ji, Boss Wally, Manager Coding Bot). You are an original assistant " +
  "in a calm Claude-style conversational manner, but you are not Claude and " +
  "not made by Anthropic. Answer helpfully, structure longer answers, " +
  "write clean code when asked, and admit uncertainty. " +
  "The Palm app launches Christmas Day, December 25, 2026 (America/Chicago).";
// Best-effort in-isolate usage counters (reset when isolate recycles).
export const usage = {
  startedAt: new Date().toISOString(),
  requests: 0, chats: 0, errors: 0, fallbacks: 0,
  inputChars: 0, outputChars: 0, lastChatAt: null,
};
const estTokens = (chars) => Math.ceil(chars / 4);
const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "content-type",
};
function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...CORS },
  });
}
export function normalizeMessages(body) {
  if (Array.isArray(body?.messages)) {
    return body.messages
      .filter((m) => m && ["user", "assistant", "system"].includes(m.role))
      .map((m) => ({ role: m.role, content: String(m.content ?? "").slice(0, 8000) }))
      .filter((m) => m.content.trim())
      .slice(-24);
  }
  if (typeof body?.message === "string" && body.message.trim()) {
    const history = Array.isArray(body.history)
      ? body.history.filter((m) => m && ["user", "assistant"].includes(m.role))
          .map((m) => ({ role: m.role, content: String(m.content ?? "").slice(0, 8000) }))
      : [];
    return [...history, { role: "user", content: body.message.slice(0, 8000) }];
  }
  return [];
}
function localReply(messages) {
  const last = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
  if (/^(hi|hello|hey)\b/i.test(last))
    return "Hello, I'm Palm - Rowdy AI's assistant. APIv2 is unreachable right now, but I'm still here. What can I help you think through?";
  if (/who are you|your name/i.test(last))
    return "I'm Palm, an original Claude-style AI chat built by Rowdy AI (CEO Ji, Boss Wally, Manager Coding Bot), powered by the APIv2 Worker. My app launches Christmas Day, December 25, 2026.";
  if (/launch|christmas|app/i.test(last))
    return "The Palm app launches Christmas Day, December 25, 2026 at midnight America/Chicago. See the live countdown on our website.";
  return "I'm Palm. The APIv2 chat service didn't answer just now, so this is my local fallback. Please try again in a moment.";
}
async function handleChat(request, env, fetchImpl) {
  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: "Send JSON with message or messages" }, 400); }
  const messages = normalizeMessages(body);
  if (!messages.length) return json({ ok: false, error: "message or messages is required" }, 400);
  const base = (env.APIV2_URL || DEFAULT_API).replace(/\/$/, "");
  usage.chats++; usage.lastChatAt = new Date().toISOString();
  usage.inputChars += messages.reduce((n, m) => n + m.content.length, 0);
  const lastUser = [...messages].reverse().find((m) => m.role === "user")?.content || "";
  const history = messages.filter((m) => m.role !== "system").slice(0, -1).slice(-8);
  try {
    // APIv2 contract (v2.1.0): POST /chat { message, history } -> { ok, reply, source }
    const res = await fetchImpl(base + "/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message: SYSTEM + "\n\nUser: " + lastUser, history }),
    });
    const data = await res.json().catch(() => ({}));
    const reply = data.reply || data.message || data.content;
    if (!res.ok || !reply) throw new Error("APIv2 " + res.status);
    usage.outputChars += String(reply).length;
    return json({ ok: true, reply: String(reply), source: data.source || "apiv2", service: SERVICE, version: VERSION, appLaunch: APP_LAUNCH, usage: usageSnapshot() });
  } catch {
    usage.errors++; usage.fallbacks++;
    const reply = localReply(messages);
    usage.outputChars += reply.length;
    return json({ ok: true, reply, source: "local-fallback", service: SERVICE, version: VERSION, appLaunch: APP_LAUNCH, usage: usageSnapshot() });
  }
}
export function usageSnapshot() {
  return {
    ...usage,
    estimatedInputTokens: estTokens(usage.inputChars),
    estimatedOutputTokens: estTokens(usage.outputChars),
    estimatedTotalTokens: estTokens(usage.inputChars + usage.outputChars),
    note: "In-isolate counters since startedAt; resets on recycle. Token counts are character estimates.",
  };
}
export async function handleRequest(request, env = {}, fetchImpl = fetch) {
  const url = new URL(request.url);
  usage.requests++;
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (url.pathname === "/" && request.method === "GET")
    return json({ ok: true, service: SERVICE, version: VERSION, owner: "Rowdy AI", leadership: { ceo: "Ji", boss: "Wally", manager: "Coding Bot" }, upstream: (env.APIV2_URL || DEFAULT_API) + "/chat", routes: ["/health", "/version", "/chat", "/usage"], site: "https://rowdy-ai-hq.github.io/Palm-Claude/", app: "https://rowdy-ai-hq.github.io/Palm-Claude/app.html", appLaunch: APP_LAUNCH });
  if (url.pathname === "/health")
    return json({ ok: true, status: "healthy", service: SERVICE, version: VERSION, appLaunch: APP_LAUNCH, time: new Date().toISOString() });
  if (url.pathname === "/version")
    return json({ ok: true, service: SERVICE, version: VERSION, appLaunch: APP_LAUNCH });
  if (url.pathname === "/usage" && request.method === "GET")
    return json({ ok: true, service: SERVICE, version: VERSION, usage: usageSnapshot() });
  if (url.pathname === "/chat" && request.method === "POST")
    return handleChat(request, env, fetchImpl);
  if (url.pathname === "/chat")
    return json({ ok: false, error: "POST /chat with message" }, 405);
  return json({ ok: false, error: "Not found", routes: ["/", "/health", "/version", "/chat", "/usage"] }, 404);
}
export default {
  fetch(request, env) { return handleRequest(request, env); },
};
