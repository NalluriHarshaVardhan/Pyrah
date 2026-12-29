/* Pyrah v2.4.1 tests: Refined Ember Dark (default) / Light / System theme.
   Run: node tests/v240.test.js */
"use strict";
const fs = require("fs");
const path = require("path");
const assert = require("assert");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
const manifest = read("app/src/main/AndroidManifest.xml");
const html = read("app/src/main/assets/index.html");
const readme = read("README.md");
const changelog = read("CHANGELOG.md");
const devnotes = read("DEVELOPER_NOTES.md");
const mainActivity = read("app/src/main/java/com/pyrah/app/MainActivity.java");
const script = html.split("<script>")[1].split("</script>")[0];
global.window = global;
const els = {};
["app", "nav", "hdr", "modal", "toast", "restbar", "themecolor"].forEach(id => {
  els[id] = { innerHTML: "", style: {}, textContent: "",
    setAttribute(k, v) { this[k] = v; } };
});
let docTheme = null;
global.document = {
  addEventListener() {},
  getElementById: id => els[id] || null,
  documentElement: { setAttribute(k, v) { if (k === "data-theme") docTheme = v; } }
};
const store = {};
global.localStorage = {
  getItem: k => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: k => { delete store[k]; }
};
global.scrollY = 0;
global.scrollTo = function () {};
const tmp = path.join(__dirname, "_v240_app.js");
fs.writeFileSync(tmp, script);
let app;
try { app = require(tmp); } finally { fs.unlinkSync(tmp); }

/* ---- Version / identity / offline ---- */
assert(manifest.includes('android:versionCode="22"'), "versionCode 22");
assert(manifest.includes('android:versionName="2.4.1"'), "versionName 2.4.1");
assert(html.includes("Pyrah v2.4.1"), "footer v2.4.1");
assert(!manifest.includes("android.permission.INTERNET"), "no INTERNET permission");

/* ---- Theme logic ---- */
assert.strictEqual(app.normTheme("dark"), "dark");
assert.strictEqual(app.normTheme("light"), "light");
assert.strictEqual(app.normTheme("system"), "system");
assert.strictEqual(app.normTheme(undefined), "dark", "missing = dark default");
assert.strictEqual(app.normTheme("neon"), "dark", "invalid = dark");
assert.strictEqual(app.resolveTheme("dark", false), "dark");
assert.strictEqual(app.resolveTheme("light", true), "light");
assert.strictEqual(app.resolveTheme("system", true), "dark", "system+dark OS");
assert.strictEqual(app.resolveTheme("system", false), "light", "system+light OS");
assert.strictEqual(app.themeLabel("system"), "System");

/* ---- Default + migration ---- */
assert.strictEqual(app.defaultState().settings.theme, "dark", "fresh default dark");
const old = app.defaultState(); delete old.settings.theme;
app.migrateState(old);
assert.strictEqual(old.settings.theme, "dark", "v2.3 data migrates to dark");
const bad = app.defaultState(); bad.settings.theme = "purple";
app.migrateState(bad);
assert.strictEqual(bad.settings.theme, "dark", "invalid stored theme normalised");

/* ---- Backup round-trip ---- */
const st = app.defaultState(); st.settings.theme = "light";
const payload = app.backupPayload(st, 123);
assert.strictEqual(payload.settings.theme, "light", "theme in backup payload");
const restored = app.parseBackup(JSON.stringify(payload));
assert.strictEqual(restored.settings.theme, "light", "theme restored from backup");
const noTheme = app.defaultState(); delete noTheme.settings.theme;
assert.strictEqual(app.parseBackup(JSON.stringify(noTheme)).settings.theme,
  "dark", "old backup without theme restores dark");

/* ---- applyTheme sets document + meta + native bridge ---- */
let bridgeTheme = null;
global.AndroidBridge = { setTheme: t => { bridgeTheme = t; } };
const S = app.getState();
S.settings.theme = "light";
assert.strictEqual(app.applyTheme(), "light");
assert.strictEqual(docTheme, "light", "data-theme=light");
assert.strictEqual(els.themecolor.content, "#fafafa", "meta theme-color light");
assert.strictEqual(bridgeTheme, "light", "native bridge light");
S.settings.theme = "dark";
assert.strictEqual(app.applyTheme(), "dark");
assert.strictEqual(docTheme, "dark");
assert.strictEqual(els.themecolor.content, "#0a0a0b");
assert.strictEqual(bridgeTheme, "dark");
delete global.AndroidBridge;

/* ---- CSS: Refined Ember dark, light per preview D ---- */
const css0 = html.split("<style>")[1].split("</style>")[0];
assert(html.includes(":root{color-scheme:dark;--bg:#0a0a0b;--card:#17171a;" +
  "--card2:#222226;--line:#34343a;--txt:#f5f2f0;--mut:#a8a29e;--acc:#e5484d;" +
  "--acc2:#f0767a"), "Refined Ember dark palette");
assert(!css0.includes("--bg:#000;") && !css0.includes("--acc:#e50914"),
  "old pure-black/bright-red dark palette gone");
const lightCss = html.split('html[data-theme="light"]{')[1].split("}")[0];
for (const v of ["--bg:#fafafa", "--card:#ffffff", "--txt:#111111",
    "--acc:#d92323", "--header:#fafafa", "--sheet:#ffffff",
    "--cal-missed:#ffffff", "--heat:#e8e8ec", "color-scheme:light"])
  assert(lightCss.includes(v), "light var " + v);
/* no dark-only hard-coded surfaces left in component CSS */
const css = html.split("<style>")[1].split("</style>")[0];
for (const bad of ["background:#1c1c1e", "background:#2c2c2e",
    "border-bottom:1px solid #2c2c2e", "color:#8e8e93",
    "background:rgba(10,10,10"])
  assert(!css.includes(bad), "hard-coded dark leak: " + bad);
for (const good of ["background:var(--header)", "background:var(--nav)",
    "background:var(--sheet)", "background:var(--toast)",
    "background:var(--rest-bg)", "var(--cal-missed)", "var(--heat-rest)"])
  assert(css.includes(good), "themed surface " + good);

/* ---- Contrast key pairs (WCAG ratio) ---- */
function lum(hex) {
  const c = [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16) / 255)
    .map(v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function ratio(a, b) {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}
assert(ratio("#111111", "#fafafa") > 12, "light text on bg");
assert(ratio("#111111", "#ffffff") > 12, "light text on card");
assert(ratio("#5f6368", "#ffffff") > 4.5, "light muted on card");
assert(ratio("#ffffff", "#d92323") > 4.5, "white on light accent");
assert(ratio("#f5f2f0", "#0a0a0b") > 12, "ember text on bg");
assert(ratio("#f5f2f0", "#17171a") > 12, "ember text on card");
assert(ratio("#a8a29e", "#17171a") > 4.5, "ember muted on card");
assert(ratio("#ffffff", "#e5484d") > 3.5, "white on ember accent");

/* ---- UI: setting + summary + system live update ---- */
S.settings.theme = "system";
const you = app.profileYouHtml();
assert(you.includes("Appearance") && you.includes('data-act="setTheme"'),
  "appearance setting in You & Settings");
for (const o of ['data-v="dark"', 'data-v="light"', 'data-v="system"'])
  assert(you.includes(o), "theme option " + o);
assert(you.includes('data-v="system" class="on"'), "current theme highlighted");
assert(app.profileHtml().includes("Theme: System"), "profile summary row");
assert(html.includes('matchMedia("(prefers-color-scheme: dark)")'),
  "system follows OS");
assert(html.includes('addEventListener("change",onScheme)'),
  "live OS change listener");
assert(app.howItWorksHtml().includes("Dark, Light or System"),
  "How Pyrah Works appearance section");

/* ---- Native status bar ---- */
assert(mainActivity.includes("public void setTheme(String resolved)"),
  "native setTheme bridge");
assert(mainActivity.includes("SYSTEM_UI_FLAG_LIGHT_STATUS_BAR"),
  "light status bar icons");

/* ---- Docs ---- */
for (const [name, doc] of [["README", readme], ["CHANGELOG", changelog],
    ["DEVELOPER_NOTES", devnotes]]) {
  assert(doc.includes("2.4.0"), name + " v2.4.0");
  assert(/Dark \/ Light \/ System|Dark, Light or System/.test(doc),
    name + " theme documented");
}
console.log("ALL V2.4.0 TESTS PASS (Refined Ember Dark default / Light / System, " +
  "persist+backup, contrast, native status bar, docs)");
process.exit(0);
