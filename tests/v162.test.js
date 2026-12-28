/* Pyrah v1.6.2 tests: QA privacy fix — Android backup disabled.
   allowBackup was true with no exclusion rules, conflicting with the
   "data stays on your phone" promise. Now allowBackup=false; manual
   JSON export is the only backup. Also audits permissions, exported
   components, cleartext and debuggable.
   Run: node tests/v162.test.js */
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

/* ---- Version + identity ---- */
assert(manifest.includes('android:versionCode="15"'), "versionCode 15");
assert(manifest.includes('android:versionName="2.1.0"'), "versionName 2.1.0");
assert(manifest.includes('package="com.pyrah.app"'),
  "package com.pyrah.app");
assert(html.includes("Pyrah v2.1.0"), "footer v2.1.0");
assert(html.includes("pyrah_v1"), "storage key pyrah_v1");

/* ---- Backup / privacy manifest audit ---- */
assert(manifest.includes('android:allowBackup="false"'),
  "allowBackup=false: Android cloud/device backup disabled");
assert(!manifest.includes('android:allowBackup="true"'),
  "allowBackup=true gone");
assert(!manifest.includes("dataExtractionRules"),
  "no dataExtractionRules to contradict allowBackup=false");
assert(!manifest.includes("fullBackupContent"),
  "no fullBackupContent to contradict allowBackup=false");
assert(manifest.includes('android:usesCleartextTraffic="false"'),
  "cleartext traffic disabled");
assert(manifest.includes('android:debuggable="false"'),
  "not debuggable");

/* ---- Permissions: exact expected set, no INTERNET ---- */
const perms = [...manifest.matchAll(
  /<uses-permission android:name="android\.permission\.([A-Z_]+)"/g)]
  .map(m => m[1]).sort();
assert.deepStrictEqual(perms, [
  "FOREGROUND_SERVICE", "FOREGROUND_SERVICE_SPECIAL_USE",
  "POST_NOTIFICATIONS", "RECEIVE_BOOT_COMPLETED", "VIBRATE",
], "exact permission set, no INTERNET/storage/location");

/* ---- Exported components: launcher + boot receiver only ---- */
const exported = [...manifest.matchAll(
  /android:name="\.(\w+)"[^>]*android:exported="true"/g)].map(m => m[1]);
assert.deepStrictEqual(exported.sort(), ["BootReceiver", "MainActivity"],
  "only MainActivity (launcher) and BootReceiver (system broadcasts) exported");
assert(/\.WorkoutService"[^>]*android:exported="false"/.test(manifest),
  "WorkoutService not exported");
assert(/\.ReminderReceiver" android:exported="false"/.test(manifest),
  "ReminderReceiver not exported");

/* ---- Privacy wording precise everywhere ---- */
for (const [name, doc] of [["README", readme], ["CHANGELOG", changelog],
                           ["DEVELOPER_NOTES", devnotes]]) {
  assert(doc.includes('allowBackup="false"'), `${name}: allowBackup=false`);
  assert(/manual\s+JSON export/i.test(doc), `${name}: manual JSON export wording`);
}
assert(readme.includes("only in the app's private on-device storage"),
  "README: private storage only");
assert(readme.includes("Backup & Recovery") &&
       readme.includes("survives uninstalling Pyrah"),
  "README: backup & recovery section");
assert(changelog.includes("## v1.6.2"), "changelog v1.6.2 entry");
assert(devnotes.includes("com.pyrah.app") &&
       /fresh\s+install/.test(devnotes),
  "dev notes: clean-break identity documented");
assert(html.includes("Android backup is disabled") &&
       html.includes("automatic local backup"),
  "in-app footer privacy wording");
assert(html.includes("Exercise data by RepDB (repdb.co)"),
  "attribution intact");
const imgDir = path.join(root, "app/src/main/assets/exercise-images");
assert(fs.readdirSync(imgDir).filter(f => f.endsWith(".webp")).length === 257,
  "257 RepDB assets");

console.log("ALL V1.6.2 TESTS PASS (allowBackup=false, no backup rules, " +
  "cleartext/debuggable false, exact permissions no INTERNET, exported " +
  "components audited, privacy wording, identity)");
process.exit(0);
