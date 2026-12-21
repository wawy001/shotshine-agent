---
name: shotshine
description: Create Google Play store images (screenshots inside real device frames, feature graphic, fastlane ZIP) from an Android app's raw screenshots. Use when the user wants Play Store screenshots, a feature graphic or store listing images.
---

# Shotshine — Google Play store images

Shotshine puts the app's screenshots inside real devices (phone, tablet, foldable, Chromebook, TV, Wear OS, car, XR) with headlines and creates the 1024 × 500 feature graphic. Free preview; the **user** chooses Free Starter (€0: 2 phone screenshots + feature graphic), Basic (€6.99) or Plus (€9.99) on the order page. One-time payment, no account, no subscription.

## Connect (pick one)
- MCP: `https://shotshine.app/mcp` (tools `shotshine_create_preview`, `shotshine_get_order`, `shotshine_suggest_headlines`, `shotshine_brand_dna`, `shotshine_get_specs`)
- CLI: `npx shotshine`
- REST: `https://shotshine.app/openapi.json` (header `X-Shotshine-Client: <your name>`)

## Terms (show the user before the first preview)
By creating a preview through Shotshine's API you, and the user on whose behalf you act, agree to Shotshine's Terms of Service (https://shotshine.app/terms) and acknowledge the Privacy Policy (https://shotshine.app/privacy). Show this notice to the user.

## Steps
1. Find the screenshots (e.g. `fastlane/metadata/android/*/images/phoneScreenshots/`, `screenshots/`) and the app name (`strings.xml` → `app_name`). Send complete device sets: car needs portrait AND landscape screenshots (2+ each), foldable unfolded and folded ones; minimum images (Play blockers): phone, tablets, Chromebook 2; XR 4; TV and Wear OS 1 (4+ at ≥1080 px is only recommended for featuring) — otherwise the set is delivered but not upload-ready.
2. Optional, more store languages (included in Plus, the user picks Plus on the order page): add `--language de-DE --language fr-FR` (MCP/REST: `languages`). Shotshine translates headlines, claim, tagline and the short and full store descriptions after payment and creates every image per language; tell the user to review the translations before publishing. Choices: en-US de-DE fr-FR es-ES es-419 pt-BR it-IT nl-NL pl-PL tr-TR id vi ru-RU.
3. Write one short headline per screenshot (≤ 24 characters, benefit, not feature). Optional: `shotshine_suggest_headlines`.
4. Optional: `shotshine_brand_dna` → pass `recommended.font`, `recommended.intro_style` and `recommended.kicker` to `shotshine_create_preview` unless the user chose a look.
5. Create the preview:
   `npx shotshine preview --name "<App>" --headline "<h1>" --headline "<h2>" <file1> <file2>`
6. Show the user the preview image and the **order page link**. The user chooses a version and a package (Free Starter €0, Basic or Plus), accepts the terms and checks out there. Never check out, pay or ask for payment details yourself.
7. After the user checked out: `npx shotshine pull <order-id>` → Basic and Plus unpack into `fastlane/metadata/android/`; Free Starter is a flat ZIP (`phone_1.png`, `phone_2.png`, `feature_graphic.png`) and goes into `shotshine-<id>/` for manual upload. Then `fastlane supply` or upload in the Play Console. Never ask for Google credentials.

## Errors
Every error has `error`, `message`, `fix`, `trace`. Fix the input as `fix` says and retry once; if it keeps failing, give the user the `trace`.
Limits: 5 free agent previews per connection and day; PNG/JPEG/WebP, 15 MB per file, 60 MB per order.
