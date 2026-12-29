// CLI against a local mock server: what is sent for the App Store, and where `pull` unpacks. Run: npm test
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { execFile, execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const CLI = resolve("bin/shotshine.js"), ID = "0a1b2c3d-0000-4000-8000-000000000000";
let kit, server, base, url = "", body = "", zip;
const tmp = () => mkdtempSync(join(tmpdir(), "shotshine-"));
const makeZip = (files) => {
  const dir = tmp();
  for (const [p, text] of Object.entries(files)) { mkdirSync(join(dir, p, ".."), { recursive: true }); writeFileSync(join(dir, p), text); }
  execFileSync("zip", ["-q", "-r", "out.zip", ...new Set(Object.keys(files).map((p) => p.split("/")[0]))], { cwd: dir });
  return readFileSync(join(dir, "out.zip"));
};
const run = (cwd, ...a) => new Promise((ok) => execFile(process.execPath, [CLI, ...a], { cwd, env: { ...process.env, SHOTSHINE_URL: base } }, (e, out, err) => ok({ code: e?.code ?? 0, out, err })));
const order = () => JSON.parse(body.match(/name="order"\r\n\r\n(.*?)\r\n--/s)[1]);

before(async () => {
  server = createServer((q, r) => {
    const parts = []; if (q.url !== "/file.zip" && !q.url.includes("/orders/")) url = q.url;
    q.on("data", (d) => parts.push(d)).on("end", () => {
      if (q.method === "POST") body = Buffer.concat(parts).toString("latin1");
      if (q.url === "/file.zip") return r.end(zip);
      r.setHeader("content-type", "application/json");
      r.end(JSON.stringify({ id: ID, step: q.method === "POST" ? "queued" : "done", progress: 100, order_page: "x", download: `${base}/file.zip`, ...(kit ? { ad_kit: kit } : {}) }));
    });
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

test("App Store order: stores, device per file, reuse and confirmations", async () => {
  const dir = tmp();
  for (const f of ["a.png", "i.png"]) writeFileSync(join(dir, f), "x");
  const r = await run(dir, "preview", "--no-wait", "--name", "Demo", "--store", "ios,android", "--reuse", "ios_tablet,tablet_10", "--confirmed", "ipad_phone", "--headline", "One", "a.png", "ios_phone=i.png");
  assert.equal(r.code, 0, r.err);
  const o = order();
  assert.deepEqual(o.platforms, ["ios", "android"]);
  assert.deepEqual(o.reuse, { targets: ["ios_tablet", "tablet_10"] });
  assert.deepEqual(o.confirmed, ["ipad_phone"]);
  assert.deepEqual(o.screenshots, [{ file: "1.png", headline: "One" }, { file: "2.png", headline: "", platforms: ["ios_phone"] }]);
});

test("variant B and status bar are sent only when asked for", async () => {
  const dir = tmp(); writeFileSync(join(dir, "a.png"), "x");
  const r = await run(dir, "preview", "--no-wait", "--name", "Demo", "--variant-b", "auto", "--status-bar", "off", "a.png");
  assert.equal(r.code, 0, r.err);
  assert.equal(order().variant_b, "auto");
  assert.equal(order().status_bar, "off");
});

test("app facts: up to four, in the order given", async () => {
  const dir = tmp(); writeFileSync(join(dir, "a.png"), "x");
  const r = await run(dir, "preview", "--no-wait", "--name", "Demo", "--fact", "Works offline", "--fact", "No account needed", "a.png");
  assert.equal(r.code, 0, r.err);
  assert.deepEqual(order().facts, ["Works offline", "No account needed"]);
  body = "";
  const five = await run(dir, "preview", "--no-wait", "--name", "Demo", ...["1", "2", "3", "4", "5"].flatMap((x) => ["--fact", `Fact ${x}`]), "a.png");
  assert.notEqual(five.code, 0);
  assert.match(five.err, /up to 4/);
  assert.equal(body, "");                                    // nothing was uploaded
});

test("look, texts, icon and logo reach the order; nothing extra without them", async () => {
  const d = tmp(); for (const f of ["a.png", "i.png", "l.png"]) writeFileSync(join(d, f), "x"); writeFileSync(join(d, "full.txt"), "Plans your week.\n");
  const r = await run(d, "preview", "--name", "Grid", "--style", "horizon", "--background", "place_desk", "--color", "#1f6feb", "--claim", "Plan more.", "--claim", "Stress less.", "--tagline", "A calm planner", "--short-description", "Plan your week", "--full-description", "full.txt", "--icon", "i.png", "--logo", "l.png", "a.png");
  assert.equal(r.code, 0, r.err); const { screenshots, ...o } = order(); assert.equal(screenshots.length, 1);
  assert.deepEqual(o, { name: "Grid", icon: "icon.png", logo: "logo.png", archetype: "horizon", theme: "place_desk", brand_hex: "#1f6feb", tagline: "A calm planner", short_description: "Plan your week", description: "Plans your week.", claim: ["Plan more.", "Stress less."] });
  assert.match(body, /filename="logo\.png"/);
  await run(d, "preview", "--name", "Grid", "a.png"); assert.deepEqual(Object.keys(order()).sort(), ["name", "screenshots"]);
  assert.equal((await run(d, "preview", "--name", "Grid", "--claim", "a", "--claim", "b", "--claim", "c", "a.png")).code, 1);
});

test("styles, check and check-texts call their endpoints; check needs the user's confirmation", async () => {
  const d = tmp(); writeFileSync(join(d, "t.json"), '{"store":"google_play"}');
  assert.equal((await run(d, "styles", "--description", "Gym log")).code, 0); assert.equal(url, "/api/v1/styles?description=Gym+log");
  const no = await run(d, "check", "https://apps.apple.com/us/app/id1"); assert.equal(no.code, 1); assert.match(no.err, /permission/); assert.equal(url, "/api/v1/styles?description=Gym+log");
  assert.equal((await run(d, "check", "https://apps.apple.com/us/app/id1", "--permission-confirmed")).code, 0); assert.equal(url, "/api/v1/check"); assert.deepEqual(JSON.parse(body), { url: "https://apps.apple.com/us/app/id1", permission_confirmed: true });
  assert.equal((await run(d, "check-texts", "t.json")).code, 0); assert.equal(url, "/api/v1/check-texts"); assert.equal(body, '{"store":"google_play"}');
});

test("status names the Launch & Ad Kit only when the order offers it", async () => {
  assert.doesNotMatch((await run(tmp(), "status", ID)).out, /Ad Kit/);
  kit = { state: "offer", price: "€4.99, one-time", url: "https://x/order?id=1" };
  assert.match((await run(tmp(), "status", ID)).out, /optional: Launch & Ad Kit.*€4\.99, one-time.*order\?id=1/);
  kit = { state: "done", download: "https://x/kit" };
  assert.match((await run(tmp(), "status", ID)).out, /ad kit: https:\/\/x\/kit/);
  kit = undefined;
});

test("Google Play order stays as before; unknown store is refused", async () => {
  const dir = tmp(); writeFileSync(join(dir, "a=b.PNG"), "x");
  await run(dir, "preview", "--no-wait", "--name", "Demo", "--platform", "phone", "./a=b.PNG");
  assert.deepEqual(order(), { name: "Demo", screenshots: [{ file: "1.png", headline: "", platforms: ["phone"] }] });
  assert.equal((await run(dir, "preview", "--name", "Demo", "--store", "apple", "./a=b.PNG")).code, 1);
});

const PAID = { "fastlane/Fastfile": "new", "fastlane/screenshots/ios/en-US/01_iphone.png": "i", "fastlane/metadata/android/en-US/images/phoneScreenshots/01.jpg": "p", "shotshine/README.txt": "r" };
test("pull: own folder by default, project texts untouched", async () => {
  zip = makeZip(PAID); const dir = tmp();
  const r = await run(dir, "pull", ID);
  assert.equal(r.code, 0, r.err);
  assert.ok(existsSync(join(dir, "shotshine-0a1b2c3d/fastlane/metadata/android/en-US/images/phoneScreenshots/01.jpg")));
  assert.ok(!existsSync(join(dir, "fastlane")));
});

test("pull --out: merges into the project root without nesting and keeps your Fastfile", async () => {
  for (const out of [".", "fastlane/metadata/android"]) {
    zip = makeZip(PAID); const dir = tmp();
    mkdirSync(join(dir, "fastlane")); writeFileSync(join(dir, "fastlane/Fastfile"), "mine");
    const r = await run(dir, "pull", ID, "--out", out);
    assert.ok(existsSync(join(dir, "fastlane/screenshots/ios/en-US/01_iphone.png")), out);
    assert.ok(existsSync(join(dir, "fastlane/metadata/android/en-US/images/phoneScreenshots/01.jpg")), out);
    assert.equal(readFileSync(join(dir, "fastlane/Fastfile"), "utf8"), "mine");
    assert.match(r.out, /kept your fastlane\/Fastfile/);
  }
});

test("pull: Free Starter (flat ZIP) goes into its own folder", async () => {
  zip = makeZip({ "phone_1.png": "1", "feature_graphic.png": "f" }); const dir = tmp();
  await run(dir, "pull", ID);
  assert.ok(existsSync(join(dir, "shotshine-0a1b2c3d/phone_1.png")));
});
