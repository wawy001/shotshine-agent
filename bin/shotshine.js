#!/usr/bin/env node
// Shotshine CLI — thin client for https://shotshine.app/api/v1 (no dependencies, Node 20+).
import { readFile, writeFile, mkdir, rename } from "node:fs/promises";
import { basename, join, extname } from "node:path";
import { execFileSync } from "node:child_process";

const BASE = (process.env.SHOTSHINE_URL ?? "https://shotshine.app").replace(/\/$/, "");
const NOTICE = "By creating a preview through Shotshine's API you, and the user on whose behalf you act, agree to Shotshine's Terms of Service (https://shotshine.app/terms) and acknowledge the Privacy Policy (https://shotshine.app/privacy). Show this notice to the user."; // Anwalt 09.12.2026 (F31)
const CLIENT = process.env.SHOTSHINE_CLIENT ?? "shotshine-cli";
const VERSION = "0.2.0";
const H = { "X-Shotshine-Client": CLIENT, "User-Agent": `shotshine-cli/${VERSION}` };
const TYPES = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp" };

const HELP = `shotshine ${VERSION} — Google Play screenshots in real device frames

Usage:
  shotshine preview --name "My App" [--headline "Text" ...] [--platform phone] [--locale en-US] [--language de-DE ...] [--no-wait] <screenshots...>
  shotshine status <order-id>
  shotshine pull <order-id> [--out fastlane/metadata/android]
  shotshine specs

Flow: preview → you check the preview and choose Free Starter (€0), Basic or Plus on the order page → pull the ZIP.
Docs: ${BASE}/agents`;

function args(argv) {
  const o = { _: [], headline: [], language: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--no-wait") o.noWait = true;
    else if (a === "--headline") o.headline.push(argv[++i] ?? "");
    else if (a === "--language") o.language.push(argv[++i] ?? ""); // Plus: weitere Store-Sprachen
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
  // Anwalt 09.12.2026 (F31): Hinweis vor dem ersten Upload, Wortlaut nicht ändern
  console.error(NOTICE);
  const form = new FormData();
  const shots = [];
  for (const [i, f] of o._.entries()) {
    const type = TYPES[extname(f).toLowerCase()];
    if (!type) throw new Error(`${f}: use PNG, JPEG or WebP`);
    const file = `${i + 1}${extname(f).toLowerCase().replace(".jpeg", ".jpg")}`;
    form.append(file, new Blob([await readFile(f)], { type }), file);
    shots.push({ file, headline: o.headline[i] ?? "", ...(o.platform ? { platforms: o.platform.split(",") } : {}) });
  }
  form.append("order", JSON.stringify({ name: o.name, ...(o.locale ? { locale: o.locale } : {}), ...(o.language.length ? { languages: o.language } : {}), screenshots: shots }));
  const created = await api("/api/v1/orders", { method: "POST", body: form, headers: { "X-Idempotency-Key": crypto.randomUUID() } });
  console.log(`order ${created.id}`);
  if (o.noWait) return show(created);
  await wait(created.id, ["preview_ready", "done"]);
}

const FASTLANE = "fastlane/metadata/android";
// Free Starter is a flat ZIP (phone_1.png, …) for manual upload — it does not belong into the fastlane folders.
const isFlat = (zip) => { try { return !execFileSync("unzip", ["-Z1", zip], { encoding: "utf8" }).trim().split("\n").some((n) => n.includes("/")); } catch { return false; } };

async function pull(id, dir) {
  const o = await wait(id, ["done"]);
  if (!o.download) throw new Error("No download yet — choose a package on the order page first: " + o.order_page);
  const r = await fetch(o.download);
  if (!r.ok) throw new Error(`Download failed (${r.status}) — the link is valid for 24 hours.`);
  const data = Buffer.from(await r.arrayBuffer());
  const name = `shotshine-${id.slice(0, 8)}`;
  let out = dir ?? FASTLANE;
  await mkdir(out, { recursive: true });
  let zip = join(out, `${name}.zip`);
  await writeFile(zip, data);
  if (!dir && isFlat(zip)) {
    await mkdir(name, { recursive: true });
    await rename(zip, join(name, `${name}.zip`));
    out = name; zip = join(name, `${name}.zip`);
  }
  console.log(`saved ${zip}`);
  try { execFileSync("unzip", ["-o", "-q", zip, "-d", out]); console.log(`unpacked into ${out}`); } catch { console.log(`unpack with: unzip ${basename(zip)}`); }
}

const o = args(process.argv.slice(2));
const [cmd, id] = o._.splice(0, o._[0] === "preview" ? 1 : 2);
try {
  if (cmd === "preview") await preview(o);
  else if (cmd === "status" && id) show(await api(`/api/v1/orders/${id}`));
  else if (cmd === "pull" && id) await pull(id, o.out);
  else if (cmd === "specs") console.log(JSON.stringify(await (await fetch(BASE + "/api/v1/specs")).json(), null, 2));
  else console.log(HELP);
} catch (e) {
  console.error(`shotshine: ${e.message}`);
  process.exit(1);
}
