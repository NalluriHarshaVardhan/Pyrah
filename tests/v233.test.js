/* Pyrah v2.4.1 tests: Thin Line SVG icons (style A) everywhere,
   no emoji UI icons, header overlap fix.
   Run: node tests/v233.test.js */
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
const script = html.split("<script>")[1].split("</script>")[0];
global.window = global;
const els = {};
["app", "nav", "hdr", "modal", "toast", "restbar"].forEach(id => {
  els[id] = { innerHTML: "", style: {}, textContent: "" };
});
global.document = {
  addEventListener() {},
  getElementById: id => els[id] || null
};
const store = {};
global.localStorage = {
  getItem: k => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: k => { delete store[k]; }
};
global.scrollY = 0;
global.scrollTo = function () {};
const tmp = path.join(__dirname, "_v233_app.js");
fs.writeFileSync(tmp, script);
let app;
try { app = require(tmp); } finally { fs.unlinkSync(tmp); }

/* ---- Version / identity / offline ---- */
assert(manifest.includes('android:versionCode="22"'), "versionCode 22");
assert(manifest.includes('android:versionName="2.4.1"'), "versionName 2.4.1");
assert(manifest.includes('package="com.pyrah.app"'), "package unchanged");
assert(html.includes("Pyrah v2.4.1"), "footer v2.4.1");
assert(changelog.includes("## v2.3.3"), "changelog v2.3.3");
assert(!manifest.includes("android.permission.INTERNET"), "still offline");
assert.strictEqual(app.LS_KEY, "pyrah_v1", "storage key unchanged");

/* ---- Thin Line icon set: complete, 24px grid, red accent ---- */
const needed = ["stats", "history", "calendar", "calculator", "ruler",
  "bell", "shield", "help", "level", "streak", "trophy", "user",
  "settings", "info", "warning", "dumbbell", "target", "check",
  "message", "gauge", "search", "home", "star", "timer", "counter"];
for (const n of needed) {
  assert(app.ICON_PATHS[n], "icon present: " + n);
  const svg = app.icon(n, 24);
  assert(svg.includes('viewBox="0 0 24 24"'), n + " 24px grid");
  assert(svg.includes('class="ticon'), n + " ticon wrapper");
}
assert(html.includes("stroke-width:1.8"), "thin 1.8px stroke");
assert(html.includes("stroke-linecap:round"), "rounded caps");
assert(html.includes("stroke-linejoin:round"), "rounded joins");
assert(html.includes(".ticon .acc{stroke:var(--acc2)}"), "red accent stroke");
assert(html.includes(".ticon .accfill{fill:var(--acc)"), "red accent fill");
assert(html.includes("stroke:currentColor"), "currentColor main stroke");
/* Most icons carry the single red accent detail */
const accented = needed.filter(n =>
  /class="acc/.test(app.ICON_PATHS[n]));
assert(accented.length >= 18, "red accent on most icons: " + accented.length);

/* ---- No emoji-as-icon in UI markup ---- */
const EMOJI_ICON = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{2764}]/u;
const profile = app.profileHtml();
assert(!EMOJI_ICON.test(profile), "Profile: no emoji icons");
assert((profile.match(/class="ticon/g) || []).length >= 12,
  "Profile: SVG icons on every row");
for (const row of ["profileYou", "profileTraining", "stats", "history",
    "calendar", "calculators", "measurements", "profileNotifications",
    "profileBackup", "resetData", "howItWorks", "profileAbout"])
  assert(profile.includes('data-v="' + row + '"'), "profile row: " + row);
const how = app.howItWorksHtml();
assert(!EMOJI_ICON.test(how), "How Pyrah Works: no emoji icons");
assert((how.match(/class="menuic"/g) || []).length >= 11,
  "How: icon tile per section");
const home = app.homeHtml();
assert(!/[\u{1F300}-\u{1FAFF}]/u.test(home), "Home: no emoji icons");
assert(home.includes('class="ticon'), "Home: SVG icons present");
const training = app.profileTrainingHtml();
assert(!EMOJI_ICON.test(training), "Training/milestones: no emoji icons");
/* Bottom tabs use the same thin-line set */
for (const t of ['icon("home",26)', 'icon("dumbbell",26)',
    'icon("search",26)', 'icon("user",26)'])
  assert(html.includes(t), "tab icon: " + t);
/* Milestones reference icon names, not emoji */
assert(!/icon:"[\u{1F300}-\u{1FAFF}]/u.test(html), "milestone icons are names");
/* Favorite star, search, rest timer, rep counter are SVG */
assert(!html.includes("★"), "no glyph star");
assert(html.includes('icon("star",22)'), "favorite star SVG");
assert(html.includes('icon("search",19)'), "search SVG");
assert(html.includes('icon("timer",20)'), "rest timer SVG");
assert(html.includes('icon("counter",20,"inline")'), "rep counter SVG");
/* Celebratory text emoji may stay (PR/workout-complete), sparks stay */
assert(html.includes("Workout complete 🎉"), "celebratory text kept");

/* ---- Header overlap fix ---- */
assert(/header\{[^}]*background:var\(--header\)/.test(html),
  "header solid background (no see-through overlap)");
assert(!/header\{[^}]*rgba\(0,0,0,\.92\)/.test(html),
  "old translucent header gone");
assert(/header\{[^}]*z-index:25/.test(html), "header above content");
assert(/header\{[^}]*border-bottom/.test(html), "header divider");
assert(html.includes("main{padding:14px 16px 48px"),
  "content padding below header + above tab bar");
assert(html.includes("scroll-margin-top:118px"),
  "headings clear the sticky header when scrolled to");
assert(html.includes(
  "body{padding-bottom:calc(var(--tabbar-h) + env(safe-area-inset-bottom) + 48px)}"),
  "bottom padding keeps headings clear of tab bar");

/* ---- Docs ---- */
assert(readme.includes("Thin Line"), "README: icon style");
assert(devnotes.includes("## v2.3.3"), "dev notes v2.3.3");
assert(changelog.includes("Thin Line"), "changelog: icon style");

console.log("ALL V2.3.3 TESTS PASS (Thin Line SVG icons, no emoji UI " +
  "icons in Profile/tabs/Home/How, header overlap fix, offline)");
process.exit(0);
