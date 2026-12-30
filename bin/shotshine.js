#!/usr/bin/env node
// Shotshine CLI — thin client for https://shotshine.app/api/v1 (no dependencies, Node 20+).
import { existsSync } from "node:fs";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { basename, join, extname } from "node:path";
import { execFileSync } from "node:child_process";

const BASE = (process.env.SHOTSHINE_URL ?? "https://shotshine.app").replace(/\/$/, "");
const NOTICE = "By creating a preview through Shotshine's API you, and the user on whose behalf you act, agree to Shotshine's Terms of Service (https://shotshine.app/terms) and acknowledge the Privacy Policy (https://shotshine.app/privacy). Show this notice to the user."; // Anwalt 09.12.2026 (F31)
const CLIENT = process.env.SHOTSHINE_CLIENT ?? "shotshine-cli";
const VERSION = "0.6.1";
const H = { "X-Shotshine-Client": CLIENT, "User-Agent": `shotshine-cli/${VERSION}` };
const TYPES = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp" };

const HELP = `shotshine ${VERSION} — App Store and Google Play screenshots in device frames

Usage:
  shotshine preview --name "My App" [--headline "Text" ...] [--platform phone] [--locale en-US] [--language de-DE ...] [--no-wait] <screenshots...>
  shotshine preview --name "My App" --store ios,android a1.png a2.png ios_phone=i1.png ios_tablet=p1.png
  shotshine status <order-id>
  shotshine pull <order-id> [--out <folder>]
  shotshine styles [--name "My App"] [--description "What the app does"]
  shotshine check <store-link> --permission-confirmed
  shotshine check-texts <texts.json>
  shotshine specs

App Store: --store ios or --store ios,android (same price). Put the device in front of a file: ios_phone=home.png.
  --reuse ios_tablet,tablet_10   create more devices from the phone screenshots
  --style horizon --background place_kitchen   look of the images (all keys: shotshine styles; default: our pick)
  --color "#1f6feb"              accent color
  --icon icon.png --logo logo.png   on the intro images and the feature graphic
  --claim "Plan more." --tagline "A calm planner"   intro image and feature graphic; up to 2 claim lines, 16 characters each
  --short-description "…" --full-description description.txt   store texts for the ZIP (Basic, Plus)
  --about "What the app does"    only helps to write headlines you leave empty
  --variant-b auto               Plus: a second design for a store test (auto, background or a style name)
  --fact "Works offline"         up to 4, 24 characters each: one more phone image (Basic, Plus); only facts the user confirmed
  --status-bar off               keep phone status bars as they are (default: clean, 10:00)
  --confirmed <value>            only after the user explicitly agreed (values: shotshine specs)

Flow: preview → you check the preview and choose Free Starter (€0), Basic or Plus on the order page → pull the ZIP.
Docs: ${BASE}/agents`;

function args(argv) {
  const o = { _: [], headline: [], language: [], confirmed: [], fact: [], claim: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--no-wait") o.noWait = true;
    else if (a === "--headline") o.headline.push(argv[++i] ?? "");
    else if (a === "--language") o.language.push(argv[++i] ?? ""); // Plus: weitere Store-Sprachen
    else if (a === "--permission-confirmed") o.permission = true; // only after the user confirmed it
    else if (a === "--claim") o.claim.push(argv[++i] ?? "");
    else if (a === "--fact") o.fact.push(argv[++i] ?? ""); // only what the user confirmed
    else if (a === "--confirmed") o.confirmed.push(...(argv[++i] ?? "").split(",").filter(Boolean)); // only after the user agreed
    else if (a.startsWith("--")) o[a.slice(2)] = argv[++i];
    else o._.push(a);
  }
  return o;
}

async function api(path, init = {}) {
  const r = await fetch(BASE + path, { ...init, headers: { ...H, ...(init.headers ?? {}) } });
  const body = await r.json().catch(() => ({}));
  if (!r.ok || body.error) {
    const fix = body.fix ? `\n  fix: ${JSON.stringify(body.fix)}` : "";
    throw new Error(`${body.message ?? body.error ?? r.statusText} (${body.error ?? r.status})${fix}${body.trace ? `\n  trace: ${body.trace}` : ""}`);
  }
  return body;
}

function show(o) {
  console.log(`${o.step} · ${o.progress ?? 0}% — ${o.message ?? ""}`);
  if (o.timeline?.length) console.log(`  steps: ${o.timeline.join(" → ")}`);
  for (const p of o.previews ?? []) console.log(`  preview: ${p.url}`);
  if (o.step === "preview_ready") console.log(`\n  Open to choose a package and download: ${o.order_page}`);
  if (o.download) console.log(`  download: ${o.download}`);
  if (o.ad_kit?.state === "offer") console.log(`  optional: Launch & Ad Kit, ad images and social posts from this set (${o.ad_kit.price}): ${o.ad_kit.url}`);
  else if (o.ad_kit?.download) console.log(`  ad kit: ${o.ad_kit.download}`);
  if (o.error) console.log(`  error: ${o.error}`);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function wait(id, until) {
  let last = "";
  for (let i = 0; i < 240; i++) {
    const o = await api(`/api/v1/orders/${id}`);
    const line = `${o.step}${o.progress}`;
    if (line !== last) { show(o); last = line; }
    if (until.includes(o.step) || o.step === "failed") return o;
    await sleep(5000);
  }
  throw new Error("Timed out — run `shotshine status " + id + "` later.");
}

async function preview(o) {
  if (!o.name) throw new Error("--name is required");
  if (!o._.length) throw new Error("Add at least one screenshot file");
  if (o.fact.length > 4) throw new Error("--fact: up to 4 facts");
  if (o.claim.length > 2) throw new Error("--claim: up to 2 lines");
  // Anwalt 09.12.2026 (F31): Hinweis vor dem ersten Upload, Wortlaut nicht ändern
  console.error(NOTICE);
  const list = (v) => (v ?? "").split(",").map((x) => x.trim()).filter(Boolean);
  const stores = list(o.store);
  for (const x of stores) if (x !== "ios" && x !== "android") throw new Error("--store: use ios, android or ios,android");
  const form = new FormData();
  const shots = [];
  for (const [i, entry] of o._.entries()) {
    const [, device, f] = entry.match(/^(?:([a-z][a-z0-9_]*)=)?(.+)$/s);
    const platforms = device ? [device] : list(o.platform);
    const type = TYPES[extname(f).toLowerCase()];
    if (!type) throw new Error(`${f}: use PNG, JPEG or WebP`);
    const file = `${i + 1}${extname(f).toLowerCase().replace(".jpeg", ".jpg")}`;
    form.append(file, new Blob([await readFile(f)], { type }), file);
    shots.push({ file, headline: o.headline[i] ?? "", ...(platforms.length ? { platforms } : {}) });
  }
  const image = {};
  for (const k of ["icon", "logo"]) if (o[k]) {
    const type = TYPES[extname(o[k]).toLowerCase()];
    if (!type) throw new Error(`${o[k]}: use PNG, JPEG or WebP`);
    image[k] = `${k}${extname(o[k]).toLowerCase().replace(".jpeg", ".jpg")}`;
    form.append(image[k], new Blob([await readFile(o[k])], { type }), image[k]);
  }
  const full = o["full-description"], look = { archetype: o.style, theme: o.background, brand_hex: o.color, tagline: o.tagline, about: o.about, short_description: o["short-description"], description: full && existsSync(full) ? (await readFile(full, "utf8")).trim() : full };
  form.append("order", JSON.stringify({ name: o.name, ...image, ...Object.fromEntries(Object.entries(look).filter(([, v]) => v)), ...(o.claim.length ? { claim: o.claim } : {}), ...(o.locale ? { locale: o.locale } : {}), ...(o.language.length ? { languages: o.language } : {}), ...(stores.length ? { platforms: stores } : {}), ...(o["variant-b"] ? { variant_b: o["variant-b"] } : {}), ...(o.fact.length ? { facts: o.fact } : {}), ...(o["status-bar"] ? { status_bar: o["status-bar"] } : {}), ...(o.reuse ? { reuse: { targets: list(o.reuse) } } : {}), ...(o.confirmed.length ? { confirmed: o.confirmed } : {}), screenshots: shots }));
  const created = await api("/api/v1/orders", { method: "POST", body: form, headers: { "X-Idempotency-Key": crypto.randomUUID() } });
  console.log(`order ${created.id}`);
  if (o.noWait) return show(created);
  await wait(created.id, ["preview_ready", "done"]);
}

// The ZIP brings its own folders (fastlane/, shotshine/; Free Starter: flat files). Default: a separate folder, so nothing in the
// project is replaced. --out . merges into the project root; an existing Fastfile always stays.
async function pull(id, dir) {
  const o = await wait(id, ["done"]);
  if (!o.download) throw new Error("No download yet — choose a package on the order page first: " + o.order_page);
  const r = await fetch(o.download);
  if (!r.ok) throw new Error(`Download failed (${r.status}) — the link is valid for 24 hours.`);
  const name = `shotshine-${id.slice(0, 8)}`;
  const out = dir === undefined ? name : dir.replace(/(^|\/)fastlane(\/metadata(\/android)?)?\/?$/, "") || ".";
  await mkdir(out, { recursive: true });
  const zip = join(out, `${name}.zip`);
  await writeFile(zip, Buffer.from(await r.arrayBuffer()));
  console.log(`saved ${zip}`);
  const keep = existsSync(join(out, "fastlane/Fastfile"));
  try {
    execFileSync("unzip", ["-o", "-q", zip, "-d", out, ...(keep ? ["-x", "fastlane/Fastfile"] : [])], { stdio: ["ignore", "ignore", "pipe"] });
    console.log(`unpacked into ${out}`);
    if (keep) console.log("kept your fastlane/Fastfile — the lanes for this set are in the ZIP");
  } catch { console.log(`unpack with: unzip ${basename(zip)}`); }
}

const o = args(process.argv.slice(2));
const [cmd, id] = o._.splice(0, o._[0] === "preview" ? 1 : 2);
try {
  if (cmd === "preview") await preview(o);
  else if (cmd === "status" && id) show(await api(`/api/v1/orders/${id}`));
  else if (cmd === "pull" && id) await pull(id, o.out);
  else if (cmd === "styles") console.log(JSON.stringify(await api(`/api/v1/styles?${new URLSearchParams(Object.entries({ name: o.name, description: o.description }).filter(([, v]) => v))}`), null, 2));
  else if (cmd === "check" && id) {
    if (!o.permission) throw new Error("--permission-confirmed is required: only for the user's own app or with the developer's permission, after the user confirmed it");
    console.log(JSON.stringify(await api("/api/v1/check", { method: "POST", body: JSON.stringify({ url: id, permission_confirmed: true }), headers: { "content-type": "application/json" } }), null, 2));
  } else if (cmd === "check-texts" && id) console.log(JSON.stringify(await api("/api/v1/check-texts", { method: "POST", body: await readFile(id, "utf8"), headers: { "content-type": "application/json" } }), null, 2));
  else if (cmd === "specs") console.log(JSON.stringify(await (await fetch(BASE + "/api/v1/specs")).json(), null, 2));
  else console.log(HELP);
} catch (e) {
  console.error(`shotshine: ${e.message}`);
  process.exit(1);
}
