# 🌴 Palm App

**Launch: Christmas Day — December 25, 2026 at 12:00 AM America/Chicago** (2026-12-25T06:00:00Z)

Live countdown: https://rowdy-ai-hq.github.io/Palm-Claude/app.html
Also on the main website: https://rowdy-ai-hq.github.io/Palm-Claude/

## What the app is

The Palm app is an installable Progressive Web App (PWA) version of Palm,
Rowdy AI's original Claude-style assistant:

- docs/app.html — app landing page with the live countdown and install button
- docs/manifest.webmanifest — PWA manifest (name, icon, standalone display)
- docs/sw.js — service worker caching the app shell for instant/offline open
- docs/assets/icon.svg — app icon
- docs/chat.html — the full chat the app opens into
- docs/assets/app.js — countdown timer (days/hours/minutes/seconds, updates
  every second), install prompt handling, service worker registration

Chat answers come from the Palm Cloudflare Worker
(palm-claude.areturns13.workers.dev/chat), powered by APIv2
(apiv2.areturns13.workers.dev/chat), with a direct APIv2 fallback.

## Install

- iPhone/iPad: Safari → Share → Add to Home Screen
- Android: Chrome → Install Palm app
- Desktop: Chrome/Edge install icon in the address bar

## Leadership

CEO Ji · Boss Wally · Manager Coding Bot — Rowdy AI.
Palm is original and not affiliated with Anthropic.
