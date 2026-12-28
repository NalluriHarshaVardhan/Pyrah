/* Pyrah v2.1.0 tests: automatic local backup & recovery.
   SAF folder backup (latest + dated rotation last 5), triggers,
   reminders, restore preview/validation, clear user copy, native
   wiring, permissions/privacy unchanged.
   Run: node tests/v210.test.js */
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
const main = read("app/src/main/java/com/pyrah/app/MainActivity.java");
const store = read("app/src/main/java/com/pyrah/app/BackupStore.java");
const notify = read("app/src/main/java/com/pyrah/app/Notify.java");
const receiver = read("app/src/main/java/com/pyrah/app/ReminderReceiver.java");
const script = html.split("<script>")[1].split("</script>")[0];
global.window = {};
global.document = { addEventListener() {}, getElementById: () => null };
const tmp = path.join(__dirname, "_v210_app.js");
fs.writeFileSync(tmp, script);
let app;
try { app = require(tmp); } finally { fs.unlinkSync(tmp); }

const DAY = 24 * 3600 * 1000;
const now = new Date("2026-12-28T18:42:00").getTime();

/* ---- Rotation: dated last 5, latest/temp untouched ---- */
assert.strictEqual(app.backupDatedName(now), "pyrah-backup-2026-12-28.json");
const names = ["pyrah-backup.json", "pyrah-backup.tmp.json", "notes.txt",
  "pyrah-backup-2026-12-28.json", "pyrah-backup-2026-12-27.json",
  "pyrah-backup-2026-12-26.json", "pyrah-backup-2026-12-25.json",
  "pyrah-backup-2026-12-24.json", "pyrah-backup-2026-12-23.json",
  "pyrah-backup-2026-12-22.json"];
const rot = app.backupRotation(names, 5);
assert.strictEqual(rot.keep.length, 5, "keeps 5 dated");
assert.deepStrictEqual(rot.remove,
  ["pyrah-backup-2026-12-23.json", "pyrah-backup-2026-12-22.json"],
  "removes oldest dated only");

/* ---- Trigger decisions / debounce contract ---- */
const on = { enabled: true, lastBackupAt: now - 2 * DAY };
assert.strictEqual(app.backupTriggerDecision(on, now, "workout", "h", "h").run, true,
  "workout completion always backs up");
assert.strictEqual(app.backupTriggerDecision(on, now, "manual", "h", "h").run, true,
  "manual always backs up");
assert.strictEqual(app.backupTriggerDecision(on, now, "change", "h", "h").run, false,
  "unchanged content skipped (debounce/no loop)");
assert.strictEqual(app.backupTriggerDecision(on, now, "change", "h2", "h").run, true,
  "changed content backs up");
assert.strictEqual(app.backupTriggerDecision(on, now, "open", "h2", "h").run, true,
  "app open backs up when >24h stale");
assert.strictEqual(app.backupTriggerDecision(
  { enabled: true, lastBackupAt: now - 3600e3 }, now, "open", "h2", "h").run, false,
  "app open skips when backup recent");
assert.strictEqual(app.backupTriggerDecision(
  { enabled: false }, now, "workout", "h", "").run, false, "off means off");
assert(html.includes("setTimeout(function(){flushAutoBackup(\"change\");},3000)"),
  "change backups debounced 3s");
assert(html.includes('scheduleAutoBackup("workout")'), "finish workout triggers backup");
assert(html.includes('scheduleAutoBackup("open")'), "app open stale check wired");

/* ---- Reminder decisions ---- */
function stateWith(backup, workouts) {
  const st = app.defaultState();
  st.settings.backup = Object.assign(st.settings.backup, backup);
  st.workouts = workouts || [{ id: "w", startedAt: now, items: [] }];
  return st;
}
assert.strictEqual(app.backupReminderDecision(stateWith({}, []), now).show, false,
  "no nudge before any data");
assert.strictEqual(app.backupReminderDecision(stateWith({ enabled: false }), now).why,
  "not-set-up", "nudge after first workout when not set up");
assert.strictEqual(app.backupReminderDecision(
  stateWith({ enabled: false, nudgeDismissedAt: now - DAY }), now).show, false,
  "dismissal snoozes");
assert.strictEqual(app.backupReminderDecision(
  stateWith({ enabled: false, nudgeDismissedAt: now - 31 * DAY }), now).show, true,
  "nudge returns after 30 days");
assert.strictEqual(app.backupReminderDecision(
  stateWith({ enabled: true, lastBackupAt: now - 31 * DAY, lastStatus: "ok" }), now).why,
  "stale-30d", "monthly reminder when stale");
assert.strictEqual(app.backupReminderDecision(
  stateWith({ enabled: true, lastBackupAt: now - DAY, lastStatus: "failed" }), now).why,
  "failed", "failed backup surfaces");
assert.strictEqual(app.backupReminderDecision(
  stateWith({ enabled: true, lastBackupAt: now - DAY, lastStatus: "ok" }), now).show,
  false, "healthy backup stays quiet");

/* ---- Settings migration defaults ---- */
const migrated = app.migrateState({ version: 1, settings: { unit: "kg" },
  routines: [], workouts: [], measurements: [], customExercises: [],
  favorites: [], migrations: { v14EmptyRoutines: true } });
assert.strictEqual(migrated.settings.backup.enabled, false, "backup default off");
assert.strictEqual(migrated.settings.backup.lastBackupAt, 0, "no fake last backup");
const fresh = app.defaultState();
assert.strictEqual(fresh.settings.backup.enabled, false, "fresh default off");
assert.strictEqual(app.isFreshState(fresh), true, "fresh state detected");
assert.strictEqual(app.isFreshState(stateWith({})), false, "data state not fresh");

/* ---- Payload: same contents, meta, no volatile status ---- */
const payload = app.backupPayload(stateWith(
  { enabled: true, folderName: "Pyrah", lastBackupAt: 123, lastError: "x" }), now);
assert.strictEqual(payload._backup.kind, "pyrah-backup", "backup meta");
assert.strictEqual(payload._backup.exportedAt, now, "exportedAt recorded");
assert.strictEqual(payload.settings.backup.lastBackupAt, undefined,
  "volatile status not in payload (no backup loop)");
assert.strictEqual(payload.workouts.length, 1, "history included");

/* ---- Import validation + preview; corrupt rejected ---- */
const good = JSON.stringify(payload);
const parsed = app.parseBackup(good);
const pv = app.backupPreview(parsed);
assert.deepStrictEqual(
  [pv.workouts, pv.routines, pv.measurements, pv.exportedAt],
  [1, 0, 0, now], "preview counts + date");
for (const bad of ["not json", "{}", JSON.stringify({ version: 1 }),
  JSON.stringify({ version: 1, workouts: [{}], routines: [] }),
  JSON.stringify({ version: 1, workouts: [], routines: [{ name: "x" }] }),
  JSON.stringify({ version: 1, workouts: [], routines: [], settings: 5 })]) {
  assert.throws(() => app.parseBackup(bad), undefined, "corrupt rejected: " + bad.slice(0, 30));
}
assert(html.includes("current data untouched"), "failure keeps current data");
assert(html.includes("Restore this backup?"), "restore preview before import");

/* ---- Status text incl. permission-revoked / folder problem ---- */
assert(app.backupStatusText({ enabled: true, folderName: "Pyrah",
  lastBackupAt: now, lastStatus: "ok" }, { configured: true, ok: true }, now)
  .includes("Last backup: today"), "last backup today text");
assert(app.backupStatusText({ enabled: true },
  { configured: true, ok: false, problem: "Folder permission was removed." }, now)
  .includes("Pick the folder again"), "revoked permission handled in copy");
assert(app.backupStatusText({ enabled: true, lastStatus: "failed",
  lastError: "disk full" }, null, now).includes("Tap Backup now to retry"),
  "failed status with retry");

/* ---- Clear user copy (in-app + README) ---- */
for (const phrase of [
  "Your data lives only on this phone",
  "survives uninstalling Pyrah",
  "cannot be recovered",
  "Choose backup folder",
  "Downloads/Pyrah",
  "Restore from backup",
  "Backup &amp; Recovery",
]) assert(html.includes(phrase), "in-app copy: " + phrase);
for (const phrase of [
  "## Backup & Recovery — please read",
  "survives uninstalling Pyrah",
  "cannot be recovered",
  "pyrah-backup.json",
  "Restore from backup",
]) assert(readme.includes(phrase), "README copy: " + phrase);
assert(changelog.includes("## v2.1.0"), "changelog v2.1.0");
assert(devnotes.includes("BackupStore.java"), "dev notes backup design");

/* ---- Native wiring: SAF, persistable, verify, rotation ---- */
assert(main.includes("ACTION_OPEN_DOCUMENT_TREE"), "folder picker SAF");
assert(main.includes("FLAG_GRANT_PERSISTABLE_URI_PERMISSION"), "persistable grant");
assert(store.includes("takePersistableUriPermission"), "permission persisted");
assert(store.includes("getPersistedUriPermissions"), "revocation checked");
assert(store.includes("pyrah-backup.tmp.json"), "temp-first write");
assert(store.includes("new JSONObject(back)"), "read-back verify parses");
assert(store.includes("KEEP_DATED = 5"), "native rotation keep 5");
assert(store.includes("DocumentsContract.createDocument"), "SAF create");
assert(!store.includes("WRITE_EXTERNAL_STORAGE"), "no broad storage permission");
assert(notify.includes("backupEnabled") && receiver.includes("ID_BACKUP"),
  "monthly backup reminder notification wired");
assert(receiver.includes("lastBackupReminderMonth"), "reminder deduped monthly");

/* ---- Identity / privacy unchanged ---- */
assert(manifest.includes('package="com.pyrah.app"'), "package unchanged");
assert(manifest.includes('android:versionCode="15"'), "versionCode 15");
assert(manifest.includes('android:versionName="2.1.0"'), "versionName 2.1.0");
assert(manifest.includes('android:allowBackup="false"'), "allowBackup=false");
const perms = [...manifest.matchAll(
  /<uses-permission android:name="android\.permission\.([A-Z_]+)"/g)]
  .map(m => m[1]).sort();
assert.deepStrictEqual(perms, [
  "FOREGROUND_SERVICE", "FOREGROUND_SERVICE_SPECIAL_USE",
  "POST_NOTIFICATIONS", "RECEIVE_BOOT_COMPLETED", "VIBRATE",
], "exact permissions, no INTERNET/storage");
assert(html.includes("Pyrah v2.1.0"), "footer v2.1.0");
assert(html.includes("Exercise data by RepDB (repdb.co)"), "attribution intact");
assert(fs.readdirSync(path.join(root, "app/src/main/assets/exercise-images"))
  .filter(f => f.endsWith(".webp")).length === 257, "257 RepDB assets");

console.log("ALL V2.1.0 TESTS PASS (auto local backup SAF, rotation last 5, " +
  "triggers/debounce, reminders, restore preview/validation, clear copy, " +
  "revoked-folder handling, privacy unchanged)");
process.exit(0);
