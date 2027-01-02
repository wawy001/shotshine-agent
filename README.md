<p align="center">
  <img src="https://shotshine.app/beispiel/sokoburi/download/02.webp" width="270" alt="Screenshot inside a real phone with headline, created by Shotshine">
  <img src="https://shotshine.app/beispiel/sokoburi/download/feature.webp" width="520" alt="Feature graphic 1024 × 500 created by Shotshine">
</p>

<h1 align="center">Shotshine for AI agents</h1>

<p align="center">
  Let Claude Code, Cursor, Codex or any agent create your <b>App Store and Google Play screenshots</b> — in device frames, with headlines and the feature graphic, as a fastlane-ready ZIP.<br>
  Free preview · Free Starter (€0) or one-time Basic (€6.99) / Plus (€9.99) · no account · no subscription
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
Then ask: *“Create App Store and Play Store screenshots for this app with Shotshine.”*

**Any terminal**
```bash
npx shotshine preview --name "My App" --headline "Plan your day" --headline "Track habits" shots/1.png shots/2.png
# → free preview + the order page link: you choose Free Starter (€0), Basic or Plus, done
# App Store, or both stores in one order at the same price: put the device in front of a file
npx shotshine preview --name "My App" --store ios,android phone=shots/1.png phone=shots/2.png ios_phone=shots/i1.png
npx shotshine pull <order-id>     # ZIP → shotshine-<id>/ (--out . merges into your project, your Fastfile stays)
npx shotshine status <order-id>   # progress and the download once it is ready
npx shotshine specs               # formats, sizes, packages
# more store languages (Plus): --language de-DE --language fr-FR (headlines, claim and store texts are translated)
```

**Cursor** `.cursor/mcp.json` · **VS Code** `.vscode/mcp.json` · **Codex** `~/.codex/config.toml` — see [shotshine.app/agents](https://shotshine.app/agents).

## What you get
- Phone, 7″ and 10″ tablet, foldable — and with Plus: Chromebook, Android TV + banner, Wear OS, Android Automotive, Android XR
- App Store: iPhone, iPad, iPhone Duo — and with Plus: Mac, Apple TV, Apple Vision Pro, Apple Watch (plain app screens)
- Phone screenshots can be reused for other devices (`--reuse ios_tablet,tablet_10`); anything Apple cares about has to be confirmed by you first
- Eight styles, 15 real places and 39 ready-made motifs (`npx shotshine styles`, then `--style horizon --background place_kitchen`)
- Check a live listing (`npx shotshine check <link> --permission-confirmed`) or draft store texts (`npx shotshine check-texts texts.json`)
- Plus: a second design for a store test (`--variant-b auto`), in its own folder `shotshine/variant_b/`
- Up to four app facts such as "Works offline" on one more phone image (`--fact "Works offline"`, Basic and Plus)
- Clean phone status bars, 10:00 and full battery (`--status-bar off` keeps yours)
- Every other screenshot inside a device frame, headline checked against real font metrics
- Feature graphic 1024 × 500, icon, store texts; with Plus up to 13 extra store languages (14 in total) from 36, including Japanese, Arabic, Hebrew, Hindi and Thai, translated automatically
- **Launch & Ad Kit (optional, €4.99 once):** ad images in 1200 × 628, 1200 × 1200, 1200 × 1500 and 1080 × 1920 plus social posts, made from a finished Basic or Plus set. You add it on the order page: [examples](https://shotshine.app/launch-ad-kit)
- **Free Starter (€0):** 2 framed phone mockups + the 1024 × 500 feature graphic for Google Play, up to 3 iPhone screenshots for the App Store, or both, as flat PNGs, original language, no watermark, no card
- Every file has the exact store size, without an alpha channel
- Basic and Plus: a GitHub Actions workflow and fastlane lanes in `shotshine/ci/` ([setup](https://shotshine.app/agents#ci)). It uploads only the images, started by hand, with a test run first
- Basic and Plus: your original screenshots and `shotshine.json` in `shotshine/source/`. Open the ZIP on the first page of [Create](https://shotshine.app/create) and swap only the screenshots that changed
- One ZIP with `fastlane supply` and `fastlane deliver` folders and ready-made lanes

## How it works
1. Your agent uploads screenshots and headlines (no account).
2. You see the free preview.
3. You pick Free Starter (€0), Basic (€6.99) or Plus (€9.99, one-time) on the order page — your agent never pays or confirms for you.
4. Your agent pulls the ZIP into your repo.

## Use it from
| | |
|---|---|
| MCP | `https://shotshine.app/mcp` (Streamable HTTP, no key; tools `shotshine_create_preview`, `shotshine_get_order`, `shotshine_suggest_headlines`, `shotshine_brand_dna`, `shotshine_list_styles`, `shotshine_check_listing`, `shotshine_check_texts`, `shotshine_get_specs`) |
| CLI | `npx shotshine` (Node 20+, no dependencies) |
| REST | [`/openapi.json`](https://shotshine.app/openapi.json) |
| Skill | [`SKILL.md`](SKILL.md) for agents that load skills |

Errors always say what to fix (`error`, `message`, `fix`, `trace`).

## Helpful guides
- [App Store screenshots with Claude Code](https://shotshine.app/app-store-screenshots-claude-code)
- [App Store screenshot sizes](https://shotshine.app/app-store-screenshot-sizes) · [Google Play screenshot sizes](https://shotshine.app/google-play-screenshot-sizes)
- [“The dimensions of one or more screenshots are wrong”](https://shotshine.app/guides/app-store-connect-screenshot-dimensions-wrong)
- [Google Play rejected your screenshots](https://shotshine.app/guides/google-play-screenshots-rejected)
- [fastlane folders for both stores](https://shotshine.app/fastlane-supply-screenshot-generator)
- [App launch image sizes](https://shotshine.app/guides/app-launch-image-sizes): ads, Stories, Product Hunt

## Privacy
Screenshots and texts are only used to create your images and are deleted after 31 days. This repository contains the skill and a thin API client — not the Shotshine service.

## License
MIT
