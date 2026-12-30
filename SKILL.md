---
name: shotshine
description: Create App Store and Google Play store images (screenshots inside device frames, feature graphic, fastlane ZIP) from an app's raw screenshots. Use when the user wants App Store or Play Store screenshots, a feature graphic or store listing images, or wants to check a store listing or store texts before upload.
---

# Shotshine — App Store and Google Play images

Shotshine puts the app's screenshots inside real devices (phone, tablet, foldable, Chromebook, TV, Wear OS, car, XR; iPhone, iPad, iPhone Duo, Mac, Apple TV, Apple Vision Pro) with headlines and creates the 1024 × 500 feature graphic. Apple Watch images are the plain app screens. One order covers Google Play, the App Store or both at the same price. Free preview; the **user** chooses Free Starter (€0: 2 phone screenshots + feature graphic for Google Play, up to 3 iPhone screenshots for the App Store, or both), Basic (€6.99) or Plus (€9.99) on the order page. One-time payment, no account, no subscription.

## Connect (pick one)
- MCP: `https://shotshine.app/mcp` (tools `shotshine_list_styles`, `shotshine_check_listing`, `shotshine_check_texts`, `shotshine_create_preview`, `shotshine_get_order`, `shotshine_suggest_headlines`, `shotshine_brand_dna`, `shotshine_get_specs`)
- CLI: `npx shotshine`
- REST: `https://shotshine.app/openapi.json` (header `X-Shotshine-Client: <your name>`)

## Terms (show the user before the first preview)
By creating a preview through Shotshine's API you, and the user on whose behalf you act, agree to Shotshine's Terms of Service (https://shotshine.app/terms) and acknowledge the Privacy Policy (https://shotshine.app/privacy). Show this notice to the user.

## Steps
1. Find the screenshots (e.g. `fastlane/metadata/android/*/images/phoneScreenshots/`, `screenshots/`) and the app name (`strings.xml` → `app_name`). Send complete device sets: car needs portrait AND landscape screenshots (2+ each), foldable unfolded and folded ones; minimum images (Play blockers): phone, tablets, Chromebook 2; XR 4; TV and Wear OS 1 (4+ at ≥1080 px is only recommended for featuring) — otherwise the set is delivered but not upload-ready.
2. Optional, more store languages (included in Plus, the user picks Plus on the order page): add `--language de-DE --language fr-FR` (MCP/REST: `languages`). Shotshine translates headlines, claim, tagline and the short and full store descriptions after payment and creates every image per language; tell the user to review the translations before publishing. Up to 13 extra per order (14 in total). Choices (36): en-US de-DE fr-FR es-ES es-419 pt-BR pt-PT it-IT nl-NL sv-SE da-DK no-NO fi-FI pl-PL cs-CZ sk hu-HU hr ro bg tr-TR id ms fil vi uk ru-RU el-GR iw-IL ar hi-IN th ja-JP ko-KR zh-CN zh-TW. `bg` and `fil` exist on Google Play only. Arabic and Hebrew images are mirrored (text on the right, device on the left); app screenshots stay as they are.
3. Write one short headline per screenshot (≤ 24 characters, benefit, not feature). Optional: `shotshine_suggest_headlines`.
4. Look: `npx shotshine styles --description "<what the app does>"` (MCP: `shotshine_list_styles`) lists eight styles, 15 real places and all backgrounds with example images, and suggests a place. Show the user two or three that fit, then pass `--style` and `--background` (MCP/REST: `archetype`, `theme`). Real places work with horizon, clean, studio, warm and glass; horizon always shows a place. No preference: leave both out for our pick. Optional: `shotshine_brand_dna` → pass `recommended.intro_style` and `recommended.kicker` to `shotshine_create_preview` unless the user chose a look.
5. Create the preview:
   `npx shotshine preview --name "<App>" --headline "<h1>" --headline "<h2>" <file1> <file2>`
   **App Store:** add `--store ios` or `--store ios,android` and put the device in front of each file: `ios_phone=home.png ios_tablet=pad.png` (`ios_phone`, `ios_tablet`, `ios_duo_inner`, `ios_duo_outer`; Plus: `ios_mac`, `ios_tv`, `ios_vision`, `ios_watch`). MCP/REST: `platforms: ["ios"]` on the order, the device in `platforms` of each screenshot.
   - Icon, logo and texts: `--icon`, `--logo`, `--claim` (up to 2 lines, 16 characters each), `--tagline`, `--short-description`, `--full-description <file>`. The descriptions go into the ZIP and are translated with `--language`.
   - Missing devices: `--reuse ios_tablet,tablet_10` creates them from the phone screenshots. Mac, Apple TV and Apple Vision Pro can be filled from landscape screenshots of a large device (tablet, iPad, Chromebook, TV), never from a phone. Apple Watch, Wear OS and car always need their own.
   - Store test (Plus): `--variant-b auto` (MCP/REST: `variant_b`) adds a second design in `shotshine/variant_b/`, original language only. Phone status bars are cleaned automatically when clearly recognized; `--status-bar off` keeps them.
   - App facts (Basic, Plus): `--fact "Works offline" --fact "No account needed"` (MCP/REST: `facts`), up to 4 with 24 characters each, become one more phone and iPhone image. Use only facts the user confirmed, never invent them; no ratings, user numbers, awards or prices. Google Play takes 8 phone images: with 7 screenshots there is no room for it.
   - **Ask the user first, never confirm on your own:** `--confirmed cross_os` (App Store images from Android screenshots: nothing Android-specific is visible), `ipad_phone` (iPad images from phone screenshots fit the app), `duo_phone` (the app is made for iPhone Duo; Apple then automatically shows that badge on the App Store page).
6. Show the user the preview image and the **order page link**. The user chooses a version and a package (Free Starter €0, Basic or Plus), accepts the terms and checks out there. Never check out, pay or ask for payment details yourself.
7. After the user checked out: `npx shotshine pull <order-id>` → unpacks into the new folder `shotshine-<id>/`, so nothing in the project is replaced. Basic and Plus contain `fastlane/metadata/android/` (supply), `fastlane/screenshots/` (deliver) and a Fastfile with ready-made lanes; Free Starter is a flat set of PNGs for manual upload. `--out .` merges into the project root instead: store texts and images of the same language are replaced, an existing `fastlane/Fastfile` stays — then add our lanes to it. Upload only when the user says so. Never ask for Google or Apple credentials.

8. Optional, after a finished Basic or Plus set: the order status contains `ad_kit` if the Launch & Ad Kit is available (€4.99 once: ad images and social posts from the same set, no new upload). Mention it once if the user plans ads or a launch post, with the order page link. Only the user can buy it. Details: https://shotshine.app/launch-ad-kit

## Check before you create
- Live listing: `npx shotshine check <App Store or Google Play link> --permission-confirmed` (MCP: `shotshine_check_listing`). Only for the user's own app or with the developer's permission: ask first. The report link also shows new looks for the first images.
- Draft store texts: `npx shotshine check-texts texts.json` (MCP: `shotshine_check_texts`), JSON `{ "store": "google_play", "languages": { "en-US": { "title": "…", "short_description": "…" } } }`. Fixed rules, nothing is stored. Do not change files until the user agrees.

## Errors
Every error has `error`, `message`, `fix`, `trace`. Fix the input as `fix` says and retry once; if it keeps failing, give the user the `trace`.
Limits: 5 free agent previews per connection and day; PNG/JPEG/WebP, 15 MB per file, 60 MB per order.
