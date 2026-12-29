/* Pyrah v2.3.0 tests: name onboarding only. No account, no login,
   no sync, no INTERNET. Run: node tests/v230.test.js */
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
const tmp = path.join(__dirname, "_v230_app.js");
fs.writeFileSync(tmp, script);
let app;
try { app = require(tmp); } finally { fs.unlinkSync(tmp); }

/* ---- Name cleaning / validation ---- */
assert.strictEqual(app.cleanName("  Alex   Kumar "), "Alex Kumar");
assert.strictEqual(app.cleanName(""), "");
assert.strictEqual(app.cleanName(null), "");
assert.strictEqual(app.cleanName("x".repeat(60)).length, 40, "max 40 chars");
assert.strictEqual(app.cleanName("  आरव  "), "आरव", "unicode names fine");

/* ---- Fresh install: prompt needed ---- */
let st = app.defaultState();
assert.strictEqual(st.settings.profileName, "");
assert.strictEqual(app.needsNamePrompt(st), true, "fresh install prompts");
/* Skip: prompt done, never nagged again */
st.settings.namePromptDone = true;
assert.strictEqual(app.needsNamePrompt(st), false, "skip = no repeat prompt");
/* Name set: no prompt */
st = app.defaultState();
st.settings.profileName = "Alex";
assert.strictEqual(app.needsNamePrompt(st), false);
/* Existing v2.2 user with data, no name fields: one-time prompt, data intact */
const existing = app.migrateState({ version: 1,
  settings: { unit: "kg", rest: 90, weeklyGoal: 4, restAllowance: 1 },
  routines: [{ id: "r1", name: "Push", items: [] }],
  workouts: [{ id: "w1", name: "Push", startedAt: 1000, durationSec: 60,
    items: [] }],
  customExercises: [], favorites: [], measurements: [], active: null,
  migrations: { v14EmptyRoutines: true } });
assert.strictEqual(app.needsNamePrompt(existing), true,
  "existing user gets one-time prompt");
assert.strictEqual(existing.workouts.length, 1, "data preserved");
assert.strictEqual(existing.routines.length, 1);
/* Existing user who already answered in a backup: no prompt */
const answered = app.migrateState(JSON.parse(JSON.stringify(existing)));
answered.settings.namePromptDone = true;
assert.strictEqual(app.needsNamePrompt(answered), false);

/* ---- Onboarding UI copy ---- */
const ob = app.nameOnboardingHtml();
assert(ob.includes("What should Pyrah call you?"), "prompt question");
assert(ob.includes("No login, no account"), "no-login copy");
assert(ob.includes("Skip for now"), "skippable");
assert(ob.includes("Continue"), "continue button");
assert(html.includes("saveOnboardName") && html.includes("skipOnboardName"));
assert(html.includes("saveProfileName"), "editable in Profile");
assert(html.includes("What should Pyrah call you?"), "profile name field");

/* ---- Name in messages / celebrations ---- */
assert(app.finishMessage({ prCount: 1, name: "Alex" })
  .includes("Alex"), "PR celebration uses name");
assert(app.finishMessage({ prCount: 1, name: "Alex" })
  .includes("Stronger than your previous best."));
assert(app.smartMessage({ event: "levelUp", level: 3,
  levelName: "Flame", name: "Alex" }).includes("Alex"),
  "level-up uses name");
assert.strictEqual(app.finishMessage({ isFirst: true }),
  "Your journey has started.", "no name = unchanged message");

/* ---- Backup includes name ---- */
st = app.defaultState();
st.settings.profileName = "Alex";
st.settings.namePromptDone = true;
const payload = app.backupPayload(st, 123);
assert.strictEqual(payload.settings.profileName, "Alex",
  "name in backup payload");
const restored = app.parseBackup(JSON.stringify(payload));
assert.strictEqual(app.profileNameOf(restored), "Alex",
  "name restored from backup");
assert.strictEqual(app.needsNamePrompt(restored), false);

/* ---- No account / sync / internet anywhere ---- */
assert(!manifest.includes('android.permission.INTERNET"'),
  "no INTERNET permission");
assert(!manifest.includes("ACCESS_NETWORK_STATE"), "no network-state");
const perms = [...manifest.matchAll(/uses-permission android:name="([^"]+)"/g)]
  .map(m => m[1]).sort();
assert.deepStrictEqual(perms, [
  "android.permission.FOREGROUND_SERVICE",
  "android.permission.FOREGROUND_SERVICE_SPECIAL_USE",
  "android.permission.POST_NOTIFICATIONS",
  "android.permission.RECEIVE_BOOT_COMPLETED",
  "android.permission.VIBRATE"
], "permissions unchanged from v2.2.0");
assert(!fs.existsSync(path.join(root,
  "app/src/main/java/com/pyrah/app/DriveSync.java")), "no DriveSync code");
assert(!fs.existsSync(path.join(root,
  "app/src/main/assets/sync-config.json")), "no sync config");
for (const bad of ["Google Drive", "driveSignIn", "syncSettingsOf",
    "oauth", "AccountManager"]) {
  assert(!html.includes(bad), "no sync code in app: " + bad);
}
assert(manifest.includes('android:versionCode="22"'), "versionCode 22");
assert(manifest.includes('android:versionName="2.4.1"'), "versionName 2.4.1");
assert(html.includes("Pyrah v2.4.1"), "footer v2.4.1");
assert(changelog.includes("## v2.3.0"), "changelog v2.3.0");
assert(changelog.includes("instead of a login"), "changelog name entry");
assert(readme.includes("What should Pyrah call you?"), "readme name onboarding");
assert(devnotes.includes("no INTERNET permission, no Google"),
  "devnotes record dropped sync decision");
assert(html.includes("Exercise data by RepDB (repdb.co)"),
  "RepDB attribution intact");

/* ---- Reorganized Profile + How Pyrah Works + complete README ---- */
for (const sec of ["## Your name, instead of a login", "## Features",
    "## Streaks & weekly goal", "## Levels & XP",
    "## Personal records", "## Smart motivational messages",
    "## Training Calendar", "## Notifications",
    "## Body measurements & calculators", "## Profile layout",
    "## Install", "## Privacy & offline",
    "## Backup & Recovery — please read", "## Credits"]) {
  assert(readme.includes(sec), "README section: " + sec);
}
for (const txt of ["Streak-at-risk alert", "Daily workout reminder",
    "Live workout notification", "Milestone notifications",
    "Backup reminder", "take **1 rest day**", "default 1, max 2",
    "Eternal Flame", "9,500", "Your journey has started.",
    "Stronger than your previous best.",
    "One missed session doesn't erase progress.",
    "You kept your commitment.", "Welcome back. Start where you are.",
    "26-week heatmap", "pyrah-backup.json", "Exercise data by RepDB"]) {
  assert(readme.includes(txt), "README covers: " + txt);
}
/* Profile grouping: main screen short with section entries + summaries.
   profileHtml needs live state; use exported html builders via source
   assertions plus how-it-works copy (pure). */
for (const v of ["profileYou", "profileTraining", "measurements",
    "profileNotifications", "profileBackup", "howItWorks",
    "profileAbout"]) {
  assert(html.includes('"' + v + '"'), "profile section route: " + v);
}
for (const h of ["<h2>You</h2>", "<h2>Training</h2>",
    "<h2>Measurements</h2>", "<h2>Notifications</h2>",
    "<h2>Backup &amp; Recovery</h2>", "<h2>Learn</h2>",
    "How Pyrah Works", "Body Measurements"]) {
  assert(html.includes(h), "profile grouping: " + h);
}
assert(html.includes("backupStatusText(backupSettingsOf(S)"),
  "backup entry shows last-backup summary status");
assert(html.includes("streak alert "), "notifications entry shows summary");
const how = app.howItWorksHtml();
for (const txt of ["How Pyrah Works", "Training streak",
    "Levels &amp; XP", "Personal records (PRs)",
    "Smart motivational messages", "Training Calendar",
    "Notifications", "Backup &amp; Recovery", "Body Measurements",
    "Calculators", "Opening the app earns nothing",
    "Your journey has started."]) {
  assert(how.includes(txt), "how-it-works covers: " + txt);
}

console.log("ALL V2.3.0 TESTS PASS (name onboarding fresh/existing/skip/" +
  "edit/backup, name in messages, no account/sync/INTERNET, " +
  "permissions unchanged, reorganized Profile, How Pyrah Works, complete README)");

process.exit(0);
