<p align="center">
  <img src="https://shotshine.app/beispiel/sokoburi/download/02.webp" width="270" alt="Screenshot inside a real phone with headline, created by Shotshine">
  <img src="https://shotshine.app/beispiel/sokoburi/download/feature.webp" width="520" alt="Feature graphic 1024 × 500 created by Shotshine">
</p>

<h1 align="center">Shotshine for AI agents</h1>

<p align="center">
  Let Claude Code, Cursor, Codex or any agent create your <b>Google Play screenshots</b> — every screenshot inside a real device, plus the feature graphic, as a fastlane-ready ZIP.<br>
  Free preview · you pay once · no account
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/shotshine"><img src="https://img.shields.io/npm/v/shotshine?color=10b981" alt="npm"></a>
  <a href="https://shotshine.app/agents"><img src="https://img.shields.io/badge/MCP-shotshine.app%2Fmcp-10b981" alt="MCP"></a>
  <a href="https://shotshine.app/openapi.json"><img src="https://img.shields.io/badge/OpenAPI-3.1-10b981" alt="OpenAPI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT"></a>
</p>

## 30-second start

**Claude Code**
```bash
claude mcp add --transport http shotshine https://shotshine.app/mcp
```
Then ask: *“Create Play Store screenshots for this app with Shotshine.”*

**Any terminal**
```bash
npx shotshine preview --name "My App" --headline "Plan your day" --headline "Track habits" shots/1.png shots/2.png
# → free preview + the order page link: you choose, pay once, done
npx shotshine pull <order-id>     # ZIP → fastlane/metadata/android/
```

**Cursor** `.cursor/mcp.json` · **VS Code** `.vscode/mcp.json` · **Codex** `~/.codex/config.toml` — see [shotshine.app/agents](https://shotshine.app/agents).

## What you get
- Phone, 7″ and 10″ tablet, foldable — and with Plus: Chromebook, Android TV + banner, Wear OS, Android Automotive, Android XR
- Every screenshot inside a real device frame, headline checked against real font metrics
- Feature graphic 1024 × 500, icon, store texts
- Every file passes Google Play's rules (size, aspect ratio, no alpha, file size)
- One ZIP in the `fastlane supply` layout

## How it works
1. Your agent uploads screenshots and headlines (no account).
2. You see the free preview.
3. You pay once on the order page — your agent never pays.
4. Your agent pulls the ZIP into your repo.

## Use it from
| | |
|---|---|
| MCP | `https://shotshine.app/mcp` (Streamable HTTP, no key) |
| CLI | `npx shotshine` (Node 20+, no dependencies) |
| REST | [`/openapi.json`](https://shotshine.app/openapi.json) |
| Skill | [`SKILL.md`](SKILL.md) for agents that load skills |

Errors always say what to fix (`error`, `message`, `fix`, `trace`).

## Privacy
Screenshots and texts are only used to create your images and are deleted after 31 days. This repository contains the skill and a thin API client — not the Shotshine service.

## License
MIT
