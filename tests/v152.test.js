/* Pyrah v1.5.2 locked-branding tests: tagline "Train with purpose.",
   brand line "FITNESS • STRENGTH • PROGRESS", old tagline gone from
   user-visible surfaces, identity preserved.
   Run: node tests/v152.test.js */
"use strict";
const fs = require("fs");
const path = require("path");
const assert = require("assert");
const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "app/src/main/assets/index.html"), "utf8");
const manifest = fs.readFileSync(path.join(root, "app/src/main/AndroidManifest.xml"), "utf8");
const readme = fs.readFileSync(path.join(root, "README.md"), "utf8");
const devnotes = fs.readFileSync(path.join(root, "DEVELOPER_NOTES.md"), "utf8");
const changelog = fs.readFileSync(path.join(root, "CHANGELOG.md"), "utf8");

// Version bump
assert(manifest.includes('android:versionCode="22"'), "versionCode 22");
assert(manifest.includes('android:versionName="2.4.1"'), "versionName 2.4.1");
assert(manifest.includes('android:label="Pyrah"'), "launcher label Pyrah");
assert(html.includes("Pyrah v2.4.1"), "footer version Pyrah v2.4.1");

// Locked branding present everywhere user-visible
for (const [name, text] of [["app", html], ["README", readme],
                            ["DEVELOPER_NOTES", devnotes],
                            ["CHANGELOG v1.5.3 entry", changelog]]) {
  assert(text.includes("Train with purpose."), `new tagline in ${name}`);
  assert(text.includes("FITNESS • STRENGTH • PROGRESS"), `brand line in ${name}`);
}
// Old tagline absent from user-visible surfaces (the v1.5.0 CHANGELOG
// entry keeps it as history).
for (const [name, text] of [["app", html], ["README", readme],
                            ["DEVELOPER_NOTES", devnotes]]) {
  assert(!text.includes("Train in fire"), `old tagline absent in ${name}`);
}
assert(html.includes('id="hdrsub">Train with purpose.</div>'),
  "header logo subtitle is new tagline");
assert((html.match(/FITNESS • STRENGTH • PROGRESS/g) || []).length >= 2,
  "brand line in header and footer (logo carries TRACK line in About)");

// Theme and logo unchanged
assert(html.includes("--acc:#e5484d"), "Refined Ember crimson accent");
const sizes = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
for (const [d, size] of Object.entries(sizes)) {
  const buf = fs.readFileSync(
    path.join(root, `app/src/main/res/mipmap-${d}/ic_launcher.png`));
  assert(buf.toString("ascii", 1, 4) === "PNG" &&
    buf.readUInt32BE(16) === size && buf.readUInt32BE(20) === size,
    `launcher icon ${d} ${size}x${size} present`);
}

// Update/data compatibility, permissions, RepDB compliance unchanged
assert(manifest.includes('package="com.pyrah.app"'), "package id com.pyrah.app");
assert(html.includes('var LS_KEY="pyrah_v1"'), "storage key pyrah_v1");
assert((manifest.match(/uses-permission/g) || []).length === 5 &&
  manifest.includes("android.permission.VIBRATE") &&
  !manifest.includes("android.permission.INTERNET"), "offline permissions only, no INTERNET");
assert(html.includes("Exercise data by RepDB (repdb.co)"), "RepDB attribution in app");
assert(readme.includes("Exercise data by RepDB (repdb.co)"), "RepDB attribution in README");
const gitignore = fs.readFileSync(path.join(root, ".gitignore"), "utf8");
assert(gitignore.includes("app/src/main/assets/exercise-images/"),
  "RepDB images stay gitignored");
const imgDir = path.join(root, "app/src/main/assets/exercise-images");
assert(fs.readdirSync(imgDir).filter(f => f.endsWith(".webp")).length === 257,
  "257 RepDB image assets bundled");

console.log("ALL V1.5.3 TESTS PASS (locked branding tagline + brand line, " +
  "old tagline absent, version, identity, attribution)");
