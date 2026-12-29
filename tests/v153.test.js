/* Pyrah v1.5.3 tests: supplied barbell-P logo used everywhere
   (launcher mark crop, in-app header/Profile, README, brand assets),
   branding strings kept, identity preserved.
   Run: node tests/v153.test.js */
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

// Logo used in-app: mark in header, full logo in Profile brand block
assert(html.includes('src="branding/pyrah-mark.webp"'), "header uses logo mark");
assert(html.includes('src="branding/pyrah-logo.webp"'), "Profile uses full logo");
for (const f of ["pyrah-logo.webp", "pyrah-mark.webp"]) {
  const p = path.join(root, "app/src/main/assets/branding", f);
  const buf = fs.readFileSync(p);
  assert(buf.toString("ascii", 0, 4) === "RIFF" &&
    buf.toString("ascii", 8, 12) === "WEBP", `${f} is a real WebP`);
  assert(buf.length < 60000, `${f} stays small (${buf.length} bytes)`);
}

// Brand assets in repo-ready location, referenced from README
function pngSize(p) {
  const buf = fs.readFileSync(p);
  assert(buf.toString("ascii", 1, 4) === "PNG", `${p} is PNG`);
  return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
}
assert.deepStrictEqual(
  pngSize(path.join(root, "assets/branding/pyrah-logo.png")), [1174, 778],
  "full logo asset 1174x778");
assert.deepStrictEqual(
  pngSize(path.join(root, "assets/branding/pyrah-mark.png")), [810, 576],
  "mark asset 810x576");
assert.deepStrictEqual(
  pngSize(path.join(root, "assets/branding/pyrah-icon-512.png")), [512, 512],
  "icon asset 512x512");
assert(readme.includes('src="assets/branding/pyrah-logo.png"'),
  "README header shows full logo");
assert(devnotes.includes("assets/branding/"), "dev notes document brand assets");
assert(changelog.includes("## v1.5.3"), "changelog v1.5.3 entry");
// Logo is original: brand assets must NOT be gitignored
const gitignore = fs.readFileSync(path.join(root, ".gitignore"), "utf8");
assert(!gitignore.includes("branding"), "brand assets not gitignored");

// Branding strings kept
for (const [name, text] of [["app", html], ["README", readme]]) {
  assert(text.includes("Train with purpose."), `tagline in ${name}`);
  assert(text.includes("FITNESS • STRENGTH • PROGRESS"), `brand line in ${name}`);
}
assert(!html.includes("Train in fire"), "old tagline absent in app");
assert(!readme.includes("weight-plate ring with a flame"),
  "old plate-flame logo description gone from README");

// Launcher icons at all densities
const sizes = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
for (const [d, size] of Object.entries(sizes)) {
  assert.deepStrictEqual(
    pngSize(path.join(root, `app/src/main/res/mipmap-${d}/ic_launcher.png`)),
    [size, size], `launcher icon ${d} ${size}x${size}`);
}

// Update/data compatibility, permissions, RepDB compliance unchanged
assert(manifest.includes('package="com.pyrah.app"'), "package id com.pyrah.app");
assert(html.includes('var LS_KEY="pyrah_v1"'), "storage key pyrah_v1");
assert((manifest.match(/uses-permission/g) || []).length === 5 &&
  manifest.includes("android.permission.VIBRATE") &&
  !manifest.includes("android.permission.INTERNET"), "offline permissions only, no INTERNET");
assert(html.includes("Exercise data by RepDB (repdb.co)"), "RepDB attribution in app");
assert(readme.includes("Exercise data by RepDB (repdb.co)"), "RepDB attribution in README");
assert(gitignore.includes("app/src/main/assets/exercise-images/"),
  "RepDB images stay gitignored");
const imgDir = path.join(root, "app/src/main/assets/exercise-images");
assert(fs.readdirSync(imgDir).filter(f => f.endsWith(".webp")).length === 257,
  "257 RepDB image assets bundled");

console.log("ALL V1.5.3 TESTS PASS (barbell-P logo everywhere: " +
  "launcher mark, in-app header/Profile, README + brand assets, " +
  "branding strings, version, identity, attribution)");
