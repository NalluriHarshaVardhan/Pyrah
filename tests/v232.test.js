/* Pyrah v2.4.1 tests: Reset Data easy to find, strong confirmation,
   backup file untouched. Run: node tests/v232.test.js */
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
global.window = {};
global.document = { addEventListener() {}, getElementById: () => null };
const tmp = path.join(__dirname, "_v232_app.js");
fs.writeFileSync(tmp, script);
let app;
try { app = require(tmp); } finally { fs.unlinkSync(tmp); }

/* ---- Version / identity / offline ---- */
assert(manifest.includes('android:versionCode="22"'), "versionCode 22");
assert(manifest.includes('android:versionName="2.4.1"'), "versionName 2.4.1");
assert(manifest.includes('package="com.pyrah.app"'), "package unchanged");
assert(html.includes("Pyrah v2.4.1"), "footer v2.4.1");
assert(changelog.includes("## v2.3.2"), "changelog v2.3.2");
assert(!manifest.includes("android.permission.INTERNET"), "still offline");
assert.strictEqual(app.LS_KEY, "pyrah_v1", "storage key unchanged");

/* ---- Findable: main Profile row + Backup + You entries + route ---- */
assert(html.includes('profileMenuRow("resetData"'), "main Profile Reset Data row");
assert(html.includes('"Reset Data"'), "labelled Reset Data");
assert(html.includes("Erase everything on this phone • backup file stays safe"),
  "warning summary on Profile row");
assert((html.match(/data-v="resetData"/g) || []).length >= 2,
  "entries in Backup & Recovery and You & Settings");
assert(html.includes('view.screen==="resetData"'), "resetData screen route");
assert(html.includes("Danger zone"), "You & Settings danger zone");

/* ---- Dedicated page explains erasure + backup safety ---- */
const page = app.resetDataHtml();
for (const t of ["Reset Data", "workouts", "routines", "streak",
    "level/XP", "PR history", "body measurements", "name and settings",
    "backup file is NOT deleted", "pyrah-backup.json",
    "restore", "Export backup first", "Type RESET to confirm",
    'id="resetConfirmInput"', 'data-act="confirmResetData"',
    'data-act="exportData"', "Cancel — keep my data",
    "cannot be recovered", "asks your name again"])
  assert(page.includes(t), "reset page: " + t);

/* ---- Strong confirmation ---- */
assert.strictEqual(app.resetConfirmationOk("RESET"), true);
assert.strictEqual(app.resetConfirmationOk(" reset "), true);
assert.strictEqual(app.resetConfirmationOk(""), false);
assert.strictEqual(app.resetConfirmationOk("yes"), false);
assert.strictEqual(app.resetConfirmationOk("RESET!"), false);
assert(html.includes('act==="confirmResetData"'), "confirm handler");
assert(html.includes("nothing was erased"), "wrong text erases nothing");

/* ---- Reset flow: fresh state, onboarding, backup untouched ---- */
const fresh = app.defaultState();
assert.strictEqual(fresh.workouts.length, 0);
assert.strictEqual(fresh.routines.length, 0);
assert.strictEqual(fresh.measurements.length, 0);
assert.strictEqual(fresh.prHistory.length, 0);
assert.strictEqual(fresh.active, null);
assert.strictEqual(app.needsNamePrompt(fresh), true, "name prompt returns");
assert.strictEqual(fresh.settings.backup.enabled, false,
  "fresh state backup off: cannot overwrite backup file");
assert(html.includes("clearTimeout(backupTimer)"), "pending auto-backup cleared");
assert(html.includes("localStorage.removeItem(LS_KEY)"), "state removed");
assert(html.includes("maybeShowNameOnboarding()"), "onboarding shown");
assert(!/confirmResetData[\s\S]{0,600}writeAutoBackup/.test(html),
  "reset never writes/deletes backup file");

/* ---- Kept features ---- */
for (const kept of ['data-act="exportData"', 'data-act="importData"',
    'data-act="setupBackup"', 'act==="delRoutine"', 'act==="delWorkout"',
    'data-act="cancelWorkout"'])
  assert(html.includes(kept), "kept: " + kept);

/* ---- Docs ---- */
const how = app.howItWorksHtml();
assert(how.includes("Profile → Reset Data"), "How: where reset lives");
assert(how.includes("type RESET"), "How: confirmation");
assert(readme.includes("Profile → Reset Data"), "README: findable");
assert(readme.includes("does not delete your backup file"),
  "README: backup safe");
assert(devnotes.includes("## v2.3.2"), "dev notes v2.3.2");

console.log("ALL V2.3.2 TESTS PASS (Reset Data on main Profile + " +
  "Backup + You, dedicated warning page, type-RESET confirmation, " +
  "fresh state + name prompt, backup file untouched, offline)");
process.exit(0);
