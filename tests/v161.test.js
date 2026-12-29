/* Pyrah v1.6.1 tests: training streak with rest days.
   Rule : default rest allowance 1 day, max 2. Each workout day
   adds 1 to the chain; rest days within allowance do not break it.
   At-risk alert fires ONLY on the due day (last day to train before
   the break): allowance 1 -> train Mon, rest Tue, alert Wed evening;
   allowance 2 -> train Mon, rest Tue-Wed, alert Thu evening.
   Run: node tests/v161.test.js */
"use strict";
const fs = require("fs");
const path = require("path");
const assert = require("assert");
const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "app/src/main/assets/index.html"), "utf8");
const manifest = fs.readFileSync(path.join(root, "app/src/main/AndroidManifest.xml"), "utf8");
const notify = fs.readFileSync(path.join(root,
  "app/src/main/java/com/pyrah/app/Notify.java"), "utf8");
const receiver = fs.readFileSync(path.join(root,
  "app/src/main/java/com/pyrah/app/ReminderReceiver.java"), "utf8");
const readme = fs.readFileSync(path.join(root, "README.md"), "utf8");
const changelog = fs.readFileSync(path.join(root, "CHANGELOG.md"), "utf8");
const devnotes = fs.readFileSync(path.join(root, "DEVELOPER_NOTES.md"), "utf8");

const script = html.split("<script>")[1].split("</script>")[0];
global.window = {};
global.document = { addEventListener() {}, getElementById: () => null };
const tmp = path.join(__dirname, "_v161_app.js");
fs.writeFileSync(tmp, script);
let app;
try { app = require(tmp); } finally { fs.unlinkSync(tmp); }
const { computeMotivation, motivationLine, notificationPlan,
  streakAlertText, restStatusText } = app;

/* Noon local, offset from fixed Wednesday 2026-12-30. */
function day(offset, hour) {
  const d = new Date(2026, 11, 30, hour == null ? 12 : hour, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  return d.getTime();
}
const W = (...offsets) => offsets.map(o => ({ startedAt: day(o) }));
const NOW = day(0, 20);
const settings = { enabled: true, reminder: true, streakAlert: true };

/* ---- Allowance normalization: default 1, max 2 ---- */
assert.strictEqual(app.normRestAllowance(undefined), 1, "missing -> default 1");
assert.strictEqual(app.normRestAllowance(0), 1);
assert.strictEqual(app.normRestAllowance(1), 1);
assert.strictEqual(app.normRestAllowance(2), 2);
assert.strictEqual(app.normRestAllowance(3), 2, "capped at max 2");
assert.strictEqual(app.normRestAllowance(99), 2, "capped at max 2");
assert.strictEqual(app.defaultState().settings.restAllowance, 1,
  "fresh install default allowance 1");
const migrated = app.ensureMotivationSettings({ settings: { unit: "kg", rest: 90 } });
assert.strictEqual(migrated.settings.restAllowance, 1, "old data gains default 1");
const kept = app.ensureMotivationSettings(
  { settings: { unit: "kg", rest: 90, restAllowance: 2 } });
assert.strictEqual(kept.settings.restAllowance, 2, "explicit 2 preserved");

/* ---- Default allowance 1: Mon train, Tue rest, Wed due ---- */
// Trained yesterday: today is the (only) rest day, streak safe, no alert
let m = computeMotivation(W(-1, -3, -5), NOW, 4); // every-other-day chain
assert.strictEqual(m.current, 3, "1-rest-day gaps keep one chain");
assert.strictEqual(m.restStatus, "lastRest");
assert.strictEqual(m.atRisk, false, "rest day itself never at risk");
assert(restStatusText(m).includes("Last rest day — train tomorrow"));
assert.deepStrictEqual(notificationPlan(settings, m, NOW, {}),
  { reminder: false, streakAlert: false }, "no notification spam on rest day");
// Trained 2 days ago: today is the DUE day, alert fires this evening
m = computeMotivation(W(-2, -4, -6), NOW, 4);
assert.strictEqual(m.current, 3, "due day: chain alive until midnight");
assert.strictEqual(m.restStatus, "trainToday");
assert.strictEqual(m.atRisk, true, "at risk only on due day");
assert(restStatusText(m).includes("Train today to save your streak"));
assert.deepStrictEqual(notificationPlan(settings, m, NOW, {}),
  { reminder: false, streakAlert: true }, "due day: streak alert only");
assert(streakAlertText(m).body.includes(
  "3-workout streak ends tonight 🔥 Rest days are done — one session saves it"),
  "alert copy: " + streakAlertText(m).body);
assert(motivationLine(m, NOW).includes("Today is your training day"), "due-day evening line");
// Trained 3 days ago: 2 consecutive non-workout days already passed -> broken
m = computeMotivation(W(-3, -5, -7), NOW, 4);
assert.strictEqual(m.current, 0, "allowance 1 breaks after 2 missed days");
assert.strictEqual(m.longest, 3, "longest chain remembered");
assert.strictEqual(m.restStatus, "broken");
assert.deepStrictEqual(notificationPlan(settings, m, NOW, {}),
  { reminder: true, streakAlert: false }, "broken: comeback reminder only");
// Trained today after a rest day: chain grows
m = computeMotivation(W(0, -2, -4), NOW, 4);
assert.strictEqual(m.current, 3);
assert.strictEqual(m.restStatus, "trained");
assert(restStatusText(m).includes("streak safe"));

/* ---- Allowance 2: Mon train, Tue-Wed rest, Thu due ---- */
m = computeMotivation(W(-1, -4, -7), NOW, 4, 2); // 2-rest-day gaps
assert.strictEqual(m.current, 3, "2-rest-day gaps keep chain at allowance 2");
assert.strictEqual(m.restStatus, "rest");
assert.strictEqual(m.restDay, 1);
assert(restStatusText(m).includes("Rest day 1 of 2 — streak safe"));
assert.deepStrictEqual(notificationPlan(settings, m, NOW, {}),
  { reminder: false, streakAlert: false }, "rest day 1 of 2: silent");
m = computeMotivation(W(-2, -5), NOW, 4, 2);
assert.strictEqual(m.restStatus, "lastRest");
assert.strictEqual(m.atRisk, false, "last rest day still not at risk");
assert(restStatusText(m).includes("Last rest day — train tomorrow"));
assert.deepStrictEqual(notificationPlan(settings, m, NOW, {}),
  { reminder: false, streakAlert: false }, "last rest day: silent");
m = computeMotivation(W(-3, -6), NOW, 4, 2); // Thu = due day
assert.strictEqual(m.current, 2);
assert.strictEqual(m.restStatus, "trainToday");
assert.strictEqual(m.atRisk, true, "allowance 2: at risk on due day only");
assert.deepStrictEqual(notificationPlan(settings, m, NOW, {}),
  { reminder: false, streakAlert: true });
m = computeMotivation(W(-4, -7), NOW, 4, 2); // 3 missed days -> broken
assert.strictEqual(m.current, 0, "allowance 2 breaks after 3 missed days");
assert.strictEqual(m.longest, 2);
// Same history, allowance change recomputes: gap of 2 rest days
const hist = W(0, -3, -6);
assert.strictEqual(computeMotivation(hist, NOW, 4, 1).current, 1,
  "2-rest gaps break chain at allowance 1");
assert.strictEqual(computeMotivation(hist, NOW, 4, 2).current, 3,
  "same history is one chain at allowance 2");
assert.strictEqual(computeMotivation(hist, NOW, 4, 3).current, 3,
  "allowance above max clamps to 2");

/* ---- Chains, longest, backdating, milestones ---- */
// Mixed gaps: longest is best chain, current is latest chain
m = computeMotivation(W(0, -2, -4, -8, -10, -12, -14), NOW, 4, 1);
assert.strictEqual(m.current, 3);
assert.strictEqual(m.longest, 4);
// Backdated workout bridges a break
m = computeMotivation(W(0, -4), NOW, 4, 1);
assert.strictEqual(m.current, 1, "gap too big before backdate");
m = computeMotivation(W(0, -2, -4), NOW, 4, 1);
assert.strictEqual(m.current, 3, "backdated session bridges the gap");
// 30-workout streak with rest days (every other day) — the whole point
const thirty = Array.from({ length: 30 }, (_, i) => ({ startedAt: day(-i * 2) }));
m = computeMotivation(thirty, NOW, 4, 1);
assert.strictEqual(m.current, 30, "30-workout streak with rest days");
assert.strictEqual(m.longest, 30);
const badge30 = m.milestones.find(b => b.id === "streak30");
assert(badge30.earned, "30-workout badge earned with rest days");
assert.strictEqual(badge30.name, "30-Workout Streak", "badge renamed");
assert(badge30.desc.includes("rest days allowed"), "badge desc explains rest");
assert.strictEqual(badge30.progress, "30/30 workouts");
const seven = computeMotivation(
  Array.from({ length: 7 }, (_, i) => ({ startedAt: day(-i * 2) })), NOW, 4, 1);
assert(seven.milestones.find(b => b.id === "streak7").earned);
assert.strictEqual(seven.milestones.find(b => b.id === "streak7").name,
  "7-Workout Streak");
assert.strictEqual(m.milestones.find(b => b.id === "streak100").name,
  "100-Workout Streak");
// Multiple workouts same day count once toward the chain
m = computeMotivation(W(0, 0, -2), NOW, 4, 1);
assert.strictEqual(m.current, 2, "same-day doubles count once");
assert.strictEqual(m.total, 3);
// Weekly goal + active weeks unchanged as secondary targets
m = computeMotivation(W(-2, -1, 0, 0), NOW, 4, 1);
assert.strictEqual(m.goalHitThisWeek, true);
assert(m.milestones.find(b => b.id === "weeklyGoal").earned);

/* ---- Notification decisions: toggles + dedupe ---- */
const due = computeMotivation(W(-2, -4), NOW, 4, 1);
const todayKey = app.dayKeyFromNum(app.localDayNum(NOW));
assert.deepStrictEqual(
  notificationPlan(settings, due, NOW, { streakAlert: todayKey }),
  { reminder: false, streakAlert: false }, "alert deduped same day");
assert.deepStrictEqual(
  notificationPlan({ enabled: true, reminder: true, streakAlert: false }, due, NOW, {}),
  { reminder: true, streakAlert: false },
  "due day + alert off: reminder covers it");
assert.deepStrictEqual(
  notificationPlan({ enabled: false }, due, NOW, {}),
  { reminder: false, streakAlert: false }, "master off: silent");
assert.deepStrictEqual(
  notificationPlan(settings, computeMotivation([], NOW, 4, 1), NOW, {}),
  { reminder: true, streakAlert: false }, "no workouts: reminder only");

/* ---- UI / native / docs wiring ---- */
for (const s of ["workout streak", "Rest days allowed in streak",
  "How Pyrah Works", "Last rest day", "Train today to save",
  "default 1, max 2", "data-chg=\"restAllowance\"",
  "streakDeadlineDay", "streakWorkouts"]) {
  assert(html.includes(s), `UI contains: ${s}`);
}
assert(!html.includes("day streak") && !html.includes("Day Streak"),
  "no daily-streak wording left in app");
assert(!html.includes("[1,2,3]"), "no 3-rest-day option in settings");
assert(html.includes("Pyrah v2.4.1"), "footer v2.4.1");
assert(manifest.includes('android:versionCode="22"'), "versionCode 22");
assert(manifest.includes('android:versionName="2.4.1"'), "versionName 2.4.1");
assert(manifest.includes('package="com.pyrah.app"'), "package com.pyrah.app");
for (const perm of ["VIBRATE", "POST_NOTIFICATIONS", "RECEIVE_BOOT_COMPLETED",
  "FOREGROUND_SERVICE", "FOREGROUND_SERVICE_SPECIAL_USE"]) {
  assert(manifest.includes(`android.permission.${perm}`), `permission ${perm}`);
}
assert(!manifest.includes("android.permission.INTERNET"), "still no INTERNET");
assert(notify.includes("streakDeadlineDay") && notify.includes("streakWorkouts")
  && notify.includes("restAllowance"), "native snapshot carries deadline");
assert(receiver.includes("deadlineToday") && receiver.includes("safeRestDay"),
  "receiver: alert only on due day, silent on safe rest days");
assert(receiver.includes("workout streak ends tonight")
  && receiver.includes("Rest days are done"), "receiver alert copy");
assert(!receiver.includes("streakDays"), "old daily-streak snapshot gone");
assert(changelog.includes("## v1.6.1") && changelog.includes("default 1, max 2"),
  "changelog v1.6.1 default 1 max 2");
assert(readme.includes("30-workout streak") && readme.includes("default 1"),
  "README training-streak rule");
assert(devnotes.includes("v1.6.1") && devnotes.includes("default 1, max 2"),
  "dev notes training-streak rule");
assert(html.includes("Exercise data by RepDB (repdb.co)"), "attribution intact");
const imgDir = path.join(root, "app/src/main/assets/exercise-images");
assert(fs.readdirSync(imgDir).filter(f => f.endsWith(".webp")).length === 257,
  "257 RepDB assets");

console.log("ALL V1.6.1 TESTS PASS (training streak: default allowance 1 / " +
  "max 2, rest days keep chain, at-risk only on due day, no rest-day " +
  "notification spam, 30-workout badge with rest days, backdate bridging, " +
  "allowance recompute, migration defaults, native deadline wiring)");
process.exit(0);
