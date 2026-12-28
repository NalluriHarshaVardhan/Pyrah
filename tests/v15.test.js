/* Pyrah v1.5.0 rebrand tests: branding, identity, and the
   2026-12-28 bug list re-verified.
   Run: node tests/v15.test.js */
"use strict";
const fs = require("fs");
const path = require("path");
const assert = require("assert");
const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "app/src/main/assets/index.html"), "utf8");
const manifest = fs.readFileSync(path.join(root, "app/src/main/AndroidManifest.xml"), "utf8");
const readme = fs.readFileSync(path.join(root, "README.md"), "utf8");

// Rebrand: user-visible name is Pyrah everywhere
assert(manifest.includes('android:label="Pyrah"'), "launcher label Pyrah");
assert(manifest.includes('android:versionCode="15"'), "versionCode 15");
assert(manifest.includes('android:versionName="2.1.0"'), "versionName 2.1.0");
assert(html.includes("<title>Pyrah</title>"), "title Pyrah");
assert(html.includes('src="branding/pyrah-mark.webp"'), "in-app logo mark (v1.5.3)");
assert(html.includes("Train with purpose."), "tagline present");
assert(html.includes("FITNESS • STRENGTH • PROGRESS"), "brand line present");
assert(!html.includes("Train in fire"), "old tagline absent");
assert(html.includes("Pyrah v2.1.0"), "footer version Pyrah v2.1.0");
assert(html.includes('"pyrah-backup.json"'), "backup filename pyrah");
assert(readme.startsWith("# Pyrah"), "README titled Pyrah");

// Identity (v2.0.0 clean break): package + storage key are Pyrah-only
assert(manifest.includes('package="com.pyrah.app"'),
  "package id com.pyrah.app");
assert(html.includes('var LS_KEY="pyrah_v1"'),
  "local-storage key pyrah_v1");
assert((manifest.match(/uses-permission/g) || []).length === 5 &&
  manifest.includes("android.permission.VIBRATE") &&
  !manifest.includes("android.permission.INTERNET"), "offline permissions only (v1.6.0 adds notifications), no INTERNET");

// RepDB attribution intact, images gitignored
assert(html.includes("Exercise data by RepDB (repdb.co)"), "RepDB attribution in app");
assert(readme.includes("Exercise data by RepDB (repdb.co)"), "RepDB attribution in README");
const gitignore = fs.readFileSync(path.join(root, ".gitignore"), "utf8");
assert(gitignore.includes("app/src/main/assets/exercise-images/"),
  "RepDB images stay gitignored");
const imgDir = path.join(root, "app/src/main/assets/exercise-images");
assert(fs.readdirSync(imgDir).filter(f => f.endsWith(".webp")).length === 257,
  "257 RepDB image assets bundled");

// Launcher icons exist at all densities
for (const d of ["mdpi", "hdpi", "xhdpi", "xxhdpi", "xxxhdpi"]) {
  const p = path.join(root, `app/src/main/res/mipmap-${d}/ic_launcher.png`);
  assert(fs.existsSync(p) && fs.statSync(p).size > 0, `icon ${d} present`);
}

// Bug list spot-checks (full suites: nav/v14/v141/photos)
assert(!html.includes("🖼"), "no duplicate framed-picture photo button");
assert(/--acc:\s*#e50914/i.test(html) || html.includes("#e50914"),
  "red accent theme present");

console.log("ALL V1.5 TESTS PASS (Pyrah branding, identity, " +
  "attribution, icons, permissions)");
