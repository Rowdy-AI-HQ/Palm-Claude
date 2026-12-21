# 🌴 Palm-Claude

**Palm** is Rowdy AI's original Claude-style AI chat — a calm, warm, conversational assistant with its own Cloudflare Worker server, connected to Rowdy's **APIv2** chat service, and a full multi-page website on GitHub Pages.

> Palm is an original work inspired by the Claude style of assistant. It does not use Anthropic branding or code, and is not affiliated with or endorsed by Anthropic. "Claude" is a trademark of Anthropic.

## Rowdy AI leadership

| Role | Who |
|---|---|
| 👑 CEO | **Ji** |
| ⭐ Boss | **Wally** |
| 🤖 Manager | **Coding Bot** |

## Live links

- **Website (GitHub Pages):** https://rowdy-ai-hq.github.io/Palm-Claude/
- **Chat:** https://rowdy-ai-hq.github.io/Palm-Claude/chat.html
- **Usage:** https://rowdy-ai-hq.github.io/Palm-Claude/usage.html
- **Palm Worker (own server):** https://palm-claude.areturns13.workers.dev
- **Worker health:** https://palm-claude.areturns13.workers.dev/health
- **Worker usage:** https://palm-claude.areturns13.workers.dev/usage
- **Upstream APIv2 chat:** https://apiv2.areturns13.workers.dev/chat
- **APIv2 repo:** https://github.com/Rowdy-AI-HQ/APIv2

## How it works

```
Browser (GitHub Pages site, docs/)
  -> Palm Worker (worker/worker.js, palm-claude.areturns13.workers.dev)
       adds Palm identity/system prompt, validation, usage counting
     -> APIv2 (apiv2.areturns13.workers.dev/chat) answers
  -> if the Palm Worker is unreachable, the site calls APIv2 directly
  -> if APIv2 is unreachable, the Worker returns a friendly local fallback
```

## Worker routes

- GET / — service info, leadership, routes, upstream
- GET /health — { ok, status: "healthy", service, version, time }
- GET /version — service name and version
- POST /chat — send {"message":"hello"} or {"messages":[{"role":"user","content":"hello"}]}; returns { ok, reply, source, usage }
- GET /usage — chats, requests, errors, fallbacks, input/output chars, estimated tokens

All responses are JSON with CORS (access-control-allow-origin: *), so the Pages site can call the Worker from the browser.

## Usage

Usage is counted two ways:

1. **Server:** the Worker's /usage endpoint reports best-effort in-isolate counters (chats, requests, fallbacks, estimated tokens = chars / 4). They reset when Cloudflare recycles the isolate. For durable quotas/billing, move counters to Cloudflare KV or D1.
2. **Browser:** the usage page also shows your own stats from localStorage (messages sent, replies, estimated tokens), with a reset button.

## Website (multi-page, docs/)

- index.html — home, live Palm/APIv2 status
- chat.html — chat UI: history in localStorage, suggestions, copy, new chat
- features.html — what Palm can do
- usage.html — server + browser usage
- developers.html — endpoints, curl examples, deploy
- about.html — Rowdy AI leadership and ecosystem
- assets/style.css, assets/app.js (config/status/usage), assets/chat.js (chat client)

GitHub Pages serves the site from the docs/ folder on main.

## Develop, test, deploy

```bash
npm test          # Node tests for the Worker (chat proxy, usage, fallback, CORS)
npm run check     # syntax-check Worker + site scripts, then tests
npm run dev       # local Worker with Wrangler
npm run deploy    # deploy palm-claude Worker to Cloudflare
```

Verify after deploy:

```bash
curl https://palm-claude.areturns13.workers.dev/health
curl -X POST https://palm-claude.areturns13.workers.dev/chat -H "content-type: application/json" -d '{"message":"Hello Palm"}'
curl https://palm-claude.areturns13.workers.dev/usage
```

CI (.github/workflows/ci.yml) runs syntax checks, tests, and site-file checks on every push and pull request. The manual "Deploy Palm Worker" workflow (.github/workflows/deploy.yml) deploys with Wrangler using the CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID secrets (same pattern as APIv2), then curls /health and /usage.

## Layout

- worker/worker.js — the Palm Cloudflare Worker (exported handler for tests)
- wrangler.toml — Worker name palm-claude, APIV2_URL var
- docs/ — GitHub Pages website
- test/worker.test.js — Worker tests
- .github/workflows/ — CI + manual deploy
- package.json — test / dev / deploy scripts

## Rowdy ecosystem

- Org: https://github.com/Rowdy-AI-HQ
- APIv2: https://github.com/Rowdy-AI-HQ/APIv2
- Palm-Claude: https://github.com/Rowdy-AI-HQ/Palm-Claude

## 🎄 Palm App — out Christmas Day

**The Palm app launches Christmas Day, December 25, 2026 at 12:00 AM
America/Chicago** (2026-12-25T06:00:00Z).

- Live countdown (days/hours/minutes/seconds, updating every second):
  https://rowdy-ai-hq.github.io/Palm-Claude/ and
  https://rowdy-ai-hq.github.io/Palm-Claude/app.html
- App version in this repo: app/ (see app/README.md), implemented as an
  installable PWA — docs/app.html, docs/manifest.webmanifest, docs/sw.js,
  docs/assets/icon.svg.
