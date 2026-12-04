# AGY Resets Bar

**English** · [简体中文](README.zh-CN.md)

Never miss an Antigravity quota reset again.

<img src="docs/screenshot-en.webp" width="520" alt="The AGY Resets panel: latest reset, stats, a four-month calendar and recent announcements">

A menu bar dashboard for [Metrix.Bar](https://metrix.bar) that watches Google Antigravity (Gemini / Argon) reset announcements on [agyresets.com](https://agyresets.com) and tells you when one lands.

## Install

Open the link, then open the downloaded file — Metrix.Bar imports `.bar` dashboards directly.

- [`agy-resets.bar`](https://cdn.jsdelivr.net/gh/0tt0/agyresets-bar@v0.4.0/agy-resets.bar)

Or paste this into your browser's address bar to import straight from the CDN:

```text
metrixbar://install?url=https%3A%2F%2Fcdn.jsdelivr.net%2Fgh%2F0tt0%2Fagyresets-bar%40v0.4.0%2Fagy-resets.bar&sha256=0692e740624c569cc5b2a47f8b399166ce3c5b77ea93c69b208305287796faa4
```

GitHub strips custom schemes from rendered Markdown, so that link is copyable text rather than a clickable anchor.

## What you get

- **How long since the last reset**, in local time or UTC.
- **Scope badges** — which models (Gemini, Argon, all) and which plans (everyone, paid) each reset covers.
- **A four-month calendar** — the rhythm, not just the latest entry.
- **Stats** — total resets, average interval and longest gap, matching the agyresets.com homepage.
- **A notification when a new announcement drops** — and never a stale one on install. Click it to jump straight to the announcement.
- **A tray menu that answers "what changed"** — the latest announcement with its age, an unread count, the last three announcements one click away, and a 30-day reset dot strip in the menu bar (macOS).
- **A notch readout** (Plus) — days since the last reset at a glance; expand it for the latest announcement plus a shortcut to the site.
- **Cached data after a restart or offline** — the last good data is shown, marked as the last failed refresh.
- **One-click screenshot sharing.**

## Good to know

- It refreshes every **2 minutes**. A failed request keeps the last good data and offers Retry.
- Requests go straight to `agyresets.com`, so that host must be reachable.
- Alerts are on by default; turning them off in the settings keeps new announcements silent instead of popping up.
- Periodic refreshes pause on battery, and resuming the computer refreshes right away.
- The dashboard language follows your Metrix.Bar display language (Chinese for `zh*`, English otherwise).

## Credits & license

Data comes from the public [agyresets.com](https://agyresets.com) API (watching @_mohansolo). Not affiliated with agyresets.com, Google, or Antigravity.

Building from source, the architecture and the host quirks this dashboard works around are documented in [AGENTS.md](AGENTS.md).

[Apache-2.0](LICENSE). "Google", "Antigravity", "Gemini" and "Argon" are trademarks of Google, used only to identify the monitored service.
