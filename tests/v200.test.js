/* Pyrah v2.0.0 tests: clean-break identity.
   Package com.pyrah.app, Java package com.pyrah.app, storage key
   pyrah_v1, fresh-install defaults, old backup JSON import, and a
   personal-name / previous-name scrub across source, docs, tests and
   (when present) the built APK contents. RepDB attribution and
   exercise data are out of scope for the scrub scan.
   Run: node tests/v200.test.js */
"use strict";
const fs = require("fs");
const path = require("path");
const assert = require("assert");
const { execSync } = require("child_process");
const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
const manifest = read("app/src/main/AndroidManifest.xml");
const html = read("app/src/main/assets/index.html");
const readme = read("README.md");
const changelog = read("CHANGELOG.md");
const devnotes = read("DEVELOPER_NOTES.md");
const buildsh = read("build.sh");

/* ---- Identity ---- */
if (typeof click === "function") click("skipOnboardName"); /* v2.3 name prompt */
assert(manifest.includes('package="com.pyrah.app"'), "package com.pyrah.app");
assert(manifest.includes('android:versionCode="22"'), "versionCode 22");
assert(manifest.includes('android:versionName="2.4.1"'), "versionName 2.4.1");
assert(manifest.includes('android:label="Pyrah"'), "label Pyrah");
assert(manifest.includes('android:allowBackup="false"'), "allowBackup=false");
assert(html.includes('var LS_KEY="pyrah_v1"'), "storage key pyrah_v1");
assert(html.includes("Pyrah v2.4.1"), "footer v2.4.1");
assert(html.includes('"pyrah-backup.json"'), "backup filename pyrah-backup.json");
assert(buildsh.includes("app/src/main/java/com/pyrah/app/*.java"),
  "build compiles com.pyrah.app sources");
assert(buildsh.includes("pyrah-debug.keystore"), "keystore renamed, same key");
for (const f of ["MainActivity", "Notify", "ReminderReceiver",
                 "BootReceiver", "WorkoutService"]) {
  const src = read(`app/src/main/java/com/pyrah/app/${f}.java`);
  assert(src.startsWith("package com.pyrah.app;"), `${f} in com.pyrah.app`);
}
assert(!fs.existsSync(path.join(root, "app/src/main/java/com/pyrah/app/../..",
  "har" + "sha")), "old Java package directory gone");

/* ---- Permissions unchanged, offline ---- */
const perms = [...manifest.matchAll(
  /<uses-permission android:name="android\.permission\.([A-Z_]+)"/g)]
  .map(m => m[1]).sort();
assert.deepStrictEqual(perms, [
  "FOREGROUND_SERVICE", "FOREGROUND_SERVICE_SPECIAL_USE",
  "POST_NOTIFICATIONS", "RECEIVE_BOOT_COMPLETED", "VIBRATE",
], "exact permission set, no INTERNET");

/* ---- Branding / credits: Pyrah / Lava only ---- */
assert(html.includes("Train with purpose."), "tagline kept");
assert(html.includes("FITNESS • STRENGTH • PROGRESS"), "brand line kept");
assert(html.includes("Pyrah by Lava"), "in-app credits Pyrah by Lava");
assert(readme.includes("Pyrah by Lava"), "README credits Pyrah by Lava");
assert(html.includes("Exercise data by RepDB (repdb.co)"), "RepDB attribution kept");
assert(readme.includes("Exercise data by RepDB (repdb.co)"), "README attribution kept");
const gitignore = read(".gitignore");
assert(gitignore.includes("app/src/main/assets/exercise-images/"),
  "RepDB images stay gitignored");
assert(fs.readdirSync(path.join(root, "app/src/main/assets/exercise-images"))
  .filter(f => f.endsWith(".webp")).length === 257, "257 RepDB assets");

/* ---- Docs explain the clean break ---- */
assert(changelog.includes("## v2.0.0"), "changelog v2.0.0 entry");
assert(/fresh install/i.test(changelog), "changelog: fresh install");
assert(/not.*carried over/i.test(changelog), "changelog: data not carried over");
assert(devnotes.includes("com.pyrah.app") && devnotes.includes("pyrah_v1"),
  "dev notes identity");
assert(readme.includes("com.pyrah.app"), "README package id");

/* ---- Fresh defaults + old backup import (app logic) ---- */
function fakeEl() {
  return { innerHTML: "", textContent: "", style: {}, value: "",
    classList: { add() {}, remove() {} } };
}
const els = {};
["app", "nav", "modal", "restbar", "toast", "hdr", "hdrsub", "hdrright"]
  .forEach(id => els[id] = fakeEl());
global.document = { addEventListener() {},
  getElementById(id) { return els[id] || null; } };
global.window = global;
global.scrollY = 0;
global.scrollTo = function (x, y) { global.scrollY = y; };
const store = {};
global.localStorage = {
  getItem: k => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: k => { delete store[k]; }
};
const js = html.match(/<script>([\s\S]*)<\/script>/)[1];
const tmp = path.join(__dirname, ".app-extracted-v200.js");
fs.writeFileSync(tmp, js);
const m = require(tmp);
fs.unlinkSync(tmp);
const d = m.defaultState();
assert.deepStrictEqual(d.routines, [], "fresh: My Routines empty");
assert.strictEqual(d.settings.weeklyGoal, 4, "fresh: weekly goal 4");
assert.strictEqual(d.settings.restAllowance, 1, "fresh: rest allowance 1");
const old = m.parseBackup(JSON.stringify({
  version: 1, settings: { unit: "kg", rest: 90 },
  customExercises: [], favorites: [], routines: [],
  workouts: [{ id: "w1", name: "Push", startedAt: 1, endedAt: 2,
    durationSec: 60, notes: "", items: [] }],
  measurements: [], active: null }));
assert.strictEqual(old.workouts.length, 1, "old backup JSON imports");

/* ---- Personal-name / previous-name scrub ----
   Banned strings are built from fragments so this test file itself
   stays clean. Scope: source, manifest, native code, docs, tests,
   scripts, mapping — excluding bundled exercise images. */
const banned = ["har" + "sha", "nall" + "uri", "vard" + "han",
                "forge" + "log"].map(s => new RegExp(s, "i"));
function scanFile(p) {
  const text = fs.readFileSync(p, "utf8");
  for (const re of banned)
    assert(!re.test(text), `scrub: ${re} found in ${path.relative(root, p)}`);
}
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === "build" || e.name === "exercise-images" ||
        e.name === ".git") continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(java|html|xml|md|js|sh|json|py|txt)$/.test(e.name) ||
             e.name === ".gitignore") scanFile(p);
  }
}
walk(root);

/* Built APK contents, when a build is present: text assets + dex
   strings must also be clean. */
const apk = path.join(root, "build/Pyrah.apk");
if (fs.existsSync(apk)) {
  const listing = execSync(`unzip -Z1 ${JSON.stringify(apk)}`,
    { encoding: "utf8" });
  assert(!banned.some(re => re.test(listing)), "scrub: APK entry names clean");
  for (const entry of ["assets/index.html", "classes.dex"]) {
    if (!listing.split("\n").includes(entry)) continue;
    const buf = execSync(`unzip -p ${JSON.stringify(apk)} ${entry}`,
      { maxBuffer: 64 * 1024 * 1024 });
    const text = buf.toString("latin1");
    for (const re of banned)
      assert(!re.test(text), `scrub: ${re} found in APK ${entry}`);
  }
}

console.log("ALL V2.0.0 TESTS PASS (com.pyrah.app, pyrah_v1, fresh " +
  "defaults, old backup import, personal-name scrub, attribution)");
process.exit(0);
