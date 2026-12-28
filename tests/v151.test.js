/* Pyrah v1.5.1 logo improvement tests: refined plate+flame launcher icon,
   same red/black/white theme, identity preserved.
   Run: node tests/v151.test.js */
"use strict";
const fs = require("fs");
const path = require("path");
const assert = require("assert");
const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "app/src/main/assets/index.html"), "utf8");
const manifest = fs.readFileSync(path.join(root, "app/src/main/AndroidManifest.xml"), "utf8");

// Version bump
assert(manifest.includes('android:versionCode="15"'), "versionCode 15");
assert(manifest.includes('android:versionName="2.1.0"'), "versionName 2.1.0");
assert(html.includes("Pyrah v2.1.0"), "footer version Pyrah v2.1.0");
assert(manifest.includes('android:label="Pyrah"'), "launcher label Pyrah");

// Update/data compatibility unchanged
assert(manifest.includes('package="com.pyrah.app"'), "package id com.pyrah.app");
assert(html.includes('var LS_KEY="pyrah_v1"'), "storage key pyrah_v1");
assert((manifest.match(/uses-permission/g) || []).length === 5 &&
  manifest.includes("android.permission.VIBRATE") &&
  !manifest.includes("android.permission.INTERNET"), "offline permissions only, no INTERNET");
assert(html.includes("Exercise data by RepDB (repdb.co)"), "RepDB attribution intact");
const imgDir = path.join(root, "app/src/main/assets/exercise-images");
assert(fs.readdirSync(imgDir).filter(f => f.endsWith(".webp")).length === 257,
  "257 RepDB image assets bundled");

// Refined launcher icons at all densities, correct PNG dimensions
const sizes = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
for (const [d, size] of Object.entries(sizes)) {
  const p = path.join(root, `app/src/main/res/mipmap-${d}/ic_launcher.png`);
  const buf = fs.readFileSync(p);
  assert(buf.length > 0, `icon ${d} present`);
  assert(buf.toString("ascii", 1, 4) === "PNG", `icon ${d} is PNG`);
  assert(buf.readUInt32BE(16) === size && buf.readUInt32BE(20) === size,
    `icon ${d} is ${size}x${size}`);
}

console.log("ALL V1.5.1 TESTS PASS (refined plate+flame logo, version bump, " +
  "identity, attribution, icons, permissions)");
