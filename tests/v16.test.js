/* Pyrah v1.6.0 tests: motivation system — streaks, weekly goal,
   milestones, notification decisions, native notification wiring.
   Run: node tests/v16.test.js */
"use strict";
const fs = require("fs");
const path = require("path");
const assert = require("assert");
const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "app/src/main/assets/index.html"), "utf8");
const manifest = fs.readFileSync(path.join(root, "app/src/main/AndroidManifest.xml"), "utf8");
const main = fs.readFileSync(path.join(root,
  "app/src/main/java/com/pyrah/app/MainActivity.java"), "utf8");
const notify = fs.readFileSync(path.join(root,
  "app/src/main/java/com/pyrah/app/Notify.java"), "utf8");
const receiver = fs.readFileSync(path.join(root,
  "app/src/main/java/com/pyrah/app/ReminderReceiver.java"), "utf8");
const boot = fs.readFileSync(path.join(root,
  "app/src/main/java/com/pyrah/app/BootReceiver.java"), "utf8");
const readme = fs.readFileSync(path.join(root, "README.md"), "utf8");
const changelog = fs.readFileSync(path.join(root, "CHANGELOG.md"), "utf8");
const devnotes = fs.readFileSync(path.join(root, "DEVELOPER_NOTES.md"), "utf8");

/* Load the app's pure logic under Node (DOM init is guarded). */
const script = html.split("<script>")[1].split("</script>")[0];
global.window = {};
global.document = { addEventListener() {}, getElementById: () => null };
const tmp = path.join(__dirname, "_v16_app.js");
fs.writeFileSync(tmp, script);
let app;
try { app = require(tmp); } finally { fs.unlinkSync(tmp); }
const { computeMotivation, motivationLine, notificationPlan, streakAlertText } = app;

/* Local-time helper: build a timestamp at noon local, offset days from a
   fixed Wednesday 2026-12-30 (local). Noon avoids DST/midnight edges. */
function day(offset, hour) {
  const d = new Date(2026, 11, 30, hour == null ? 12 : hour, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  return d.getTime();
}
const W = (...offsets) => offsets.map(o => ({ startedAt: day(o) }));
const NOW = day(0, 20); // Wednesday evening

// Today done: streak counts back from today
let m = computeMotivation(W(0, -1, -2), NOW, 4);
assert.strictEqual(m.current, 3, "today done streak 3");
assert.strictEqual(m.todayDone, true);
assert.strictEqual(m.atRisk, false);

// Today pending after training yesterday: rest day 1 (default allowance
// 1, max 2 — v1.6.1 training streak), streak safe, not at risk
m = computeMotivation(W(-1, -2, -3), NOW, 4);
assert.strictEqual(m.current, 3, "rest day keeps training streak");
assert.strictEqual(m.atRisk, false, "rest day itself is not at risk");
assert.strictEqual(m.restStatus, "lastRest", "allowance 1: today is the last rest day");
assert.strictEqual(m.restAllowance, 1, "default allowance 1");

// Last workout 2 days ago at allowance 1: today is the DUE day
m = computeMotivation(W(-2, -3, -4), NOW, 4);
assert.strictEqual(m.current, 3, "due day keeps streak until midnight");
assert.strictEqual(m.restStatus, "trainToday");
assert.strictEqual(m.atRisk, true, "at risk only on due day");
// Last workout 4 days ago: chain broken
m = computeMotivation(W(-4, -5, -6), NOW, 4);
assert.strictEqual(m.current, 0, "3+ days without workout breaks streak");
assert.strictEqual(m.longest, 3, "longest remembered");
assert.strictEqual(m.atRisk, false);

// 1 rest day inside history keeps one chain (v1.6.1)
m = computeMotivation(W(0, -1, -3, -4, -5, -6), NOW, 4);
assert.strictEqual(m.current, 6, "rest gap within allowance keeps chain");
assert.strictEqual(m.longest, 6);

// Multiple workouts same day count once for streak, twice for total/goal
m = computeMotivation(W(0, 0, -1), NOW, 4);
assert.strictEqual(m.current, 2);
assert.strictEqual(m.total, 3);
assert.strictEqual(m.weekCount, 3, "two today + one yesterday this Mon-Sun week");

// Backdated workout bridges a too-big gap and restores the chain
m = computeMotivation(W(0, -4), NOW, 4);
assert.strictEqual(m.current, 1, "3 rest days break chain before backdate");
m = computeMotivation(W(0, -2, -4), NOW, 4);
assert.strictEqual(m.current, 3, "backdated workout bridges the gap");

// Deleted workout (simply absent) breaks it again — recompute is pure
m = computeMotivation(W(0, -4), NOW, 4);
assert.strictEqual(m.longest, 1);

// Weekly goal: Mon 2026-12-28 .. Sun 2027-01-03; Wed is index 2
m = computeMotivation(W(-2, -1, 0), NOW, 4); // Mon, Tue, Wed
assert.deepStrictEqual(m.weekDays, [true, true, true, false, false, false, false]);
assert.strictEqual(m.weekCount, 3);
assert.strictEqual(m.goalHitThisWeek, false);
m = computeMotivation(W(-2, -1, 0, 0), NOW, 4);
assert.strictEqual(m.goalHitThisWeek, true, "4th workout hits goal");
assert(m.milestones.find(b => b.id === "weeklyGoal").earned, "weekly goal badge");

// Sunday belongs to the week that started the previous Monday
const sunday = day(4, 12); // 2027-01-03 Sunday
m = computeMotivation(W(4, 3, 2, 1, 0, -1, -2), sunday, 4);
assert.strictEqual(m.weekCount, 7, "full Mon-Sun week counts 7");
assert.strictEqual(m.current, 7);

// Active weeks: rest days inside a week do not break it; empty current
// week does not break it either
m = computeMotivation(W(-9, -2), NOW, 4); // last week + this week
assert.strictEqual(m.activeWeeks, 2);
m = computeMotivation(W(-9), NOW, 4); // only last week, this week empty so far
assert.strictEqual(m.activeWeeks, 1, "pending current week keeps active weeks");
m = computeMotivation(W(-16), NOW, 4); // two weeks ago only
assert.strictEqual(m.activeWeeks, 0, "skipped week breaks active weeks");

// Milestones
m = computeMotivation(W(0), NOW, 4);
assert(m.milestones.find(b => b.id === "first").earned);
assert(!m.milestones.find(b => b.id === "streak7").earned);
const seven = computeMotivation(W(0, -1, -2, -3, -4, -5, -6), NOW, 4);
assert(seven.milestones.find(b => b.id === "streak7").earned, "7-workout badge");
const ten = computeMotivation(Array.from({ length: 10 }, (_, i) => ({ startedAt: day(-i * 2) })), NOW, 4);
assert(ten.milestones.find(b => b.id === "workouts10").earned, "10 workouts badge");
assert.strictEqual(ten.milestones.length, 8, "8 milestones");

// Motivation lines by state
assert(motivationLine(computeMotivation([], NOW, 4), NOW).includes("first workout"));
assert(motivationLine(computeMotivation(W(-2, -3), NOW, 4), NOW).includes("Today is your training day"),
  "deadline-day evening line");
assert(motivationLine(computeMotivation(W(-1, -2), NOW, 4), NOW).includes("Last rest day"),
  "rest-day line is calm, not alarming");
assert(motivationLine(computeMotivation(W(0, -1), NOW, 4), NOW).length > 10);

// Notification decisions
const settings = { enabled: true, reminder: true, streakAlert: true };
const atRisk = computeMotivation(W(-2, -3), NOW, 4); // due day at allowance 1
assert.strictEqual(atRisk.atRisk, true, "deadline day is at risk");
let plan = notificationPlan(settings, atRisk, NOW, {});
assert.deepStrictEqual(plan, { reminder: false, streakAlert: true },
  "deadline day: streak alert only, no reminder spam");
// Safe rest day: nothing fires
plan = notificationPlan(settings, computeMotivation(W(-1, -2), NOW, 4), NOW, {});
assert.deepStrictEqual(plan, { reminder: false, streakAlert: false },
  "rest day: no notifications");
plan = notificationPlan(settings, computeMotivation(W(-1, -2), NOW, 4, 2), NOW, {});
assert.deepStrictEqual(plan, { reminder: false, streakAlert: false },
  "allowance 2, rest day 1: no notifications");
// No duplicate same day
const todayKey = app.dayKeyFromNum(app.localDayNum(NOW));
plan = notificationPlan(settings, atRisk, NOW,
  { reminder: todayKey, streakAlert: todayKey });
assert.deepStrictEqual(plan, { reminder: false, streakAlert: false },
  "dedupe same day");
// Already trained today: nothing fires
plan = notificationPlan(settings, computeMotivation(W(0, -1), NOW, 4), NOW, {});
assert.deepStrictEqual(plan, { reminder: false, streakAlert: false });
// No streak: reminder may fire, streak alert must not
plan = notificationPlan(settings, computeMotivation([], NOW, 4), NOW, {});
assert.deepStrictEqual(plan, { reminder: true, streakAlert: false });
// Master toggle / per-type toggles off
assert.deepStrictEqual(
  notificationPlan({ enabled: false }, atRisk, NOW, {}),
  { reminder: false, streakAlert: false });
assert.deepStrictEqual(
  notificationPlan({ enabled: true, reminder: false, streakAlert: true }, atRisk, NOW, {}),
  { reminder: false, streakAlert: true });
// Deadline day with streak alert off: reminder covers it
assert.deepStrictEqual(
  notificationPlan({ enabled: true, reminder: true, streakAlert: false }, atRisk, NOW, {}),
  { reminder: true, streakAlert: false });
// Streak alert copy
assert(streakAlertText(atRisk).body.includes("2-workout streak ends tonight"));

// Settings defaults + migration for old data
const st = app.ensureMotivationSettings({ settings: { unit: "kg", rest: 90 } });
assert.strictEqual(st.settings.weeklyGoal, 4);
assert.strictEqual(st.settings.notifications.reminderTime, "18:00");
assert.strictEqual(st.settings.notifications.streakAlertTime, "19:00");
const def = app.defaultState();
assert.strictEqual(def.settings.weeklyGoal, 4, "fresh install weekly goal 4");

// UI wiring present
for (const s of ["motivationCardHtml", "workout streak", "Weekly goal",
  "Streak &amp; Milestones", "Motivation &amp; Notifications",
  "Send test notification", "Enable notifications",
  "How Pyrah Works", "TRAIN TODAY", "Rest day"]) {
  assert(html.includes(s), `UI contains: ${s}`);
}
assert(html.includes("Pyrah v2.4.1"), "footer v2.4.1");

// Manifest: version + permissions (offline: no INTERNET)
assert(manifest.includes('android:versionCode="22"'), "versionCode 22");
assert(manifest.includes('android:versionName="2.4.1"'), "versionName 2.4.1");
assert(manifest.includes('android:label="Pyrah"'), "label Pyrah");
assert(manifest.includes('package="com.pyrah.app"'), "package com.pyrah.app");
for (const perm of ["VIBRATE", "POST_NOTIFICATIONS", "RECEIVE_BOOT_COMPLETED",
  "FOREGROUND_SERVICE", "FOREGROUND_SERVICE_SPECIAL_USE"]) {
  assert(manifest.includes(`android.permission.${perm}`), `permission ${perm}`);
}
assert(!manifest.includes("android.permission.INTERNET"), "still no INTERNET");
assert(!manifest.includes("SCHEDULE_EXACT_ALARM"), "no exact-alarm permission");
assert(manifest.includes("ReminderReceiver") && manifest.includes("BootReceiver")
  && manifest.includes("BOOT_COMPLETED"), "receivers declared");
assert(manifest.includes('android:launchMode="singleTop"'), "notification tap reuses activity");

// Native wiring: permission flow, inexact alarms, dedupe, channels, icon
for (const s of ["getNotificationState", "requestNotificationPermission",
  "scheduleNotifications", "testNotification", "notifyMilestone",
  "POST_NOTIFICATIONS", "__notifPermission", "__openScreen"]) {
  assert(main.includes(s), `MainActivity bridge: ${s}`);
}
assert(notify.includes("setAndAllowWhileIdle"), "inexact wake-capable alarms");
assert(notify.includes("ic_launcher"), "Pyrah icon on notifications");
assert(notify.includes("0xFFE50914"), "red accent");
assert(receiver.includes("lastStreakAlertDay") && receiver.includes("lastReminderDay"),
  "once-per-day dedupe in receiver");
assert(receiver.includes("workout streak ends tonight"), "streak alert copy native");
assert(receiver.includes("trainedToday"), "fire-time recheck suppresses after workout");
assert(boot.includes("scheduleAll"), "boot reschedules alarms");

// Docs + attribution + assets unchanged
assert(changelog.includes("## v1.6.0"), "changelog v1.6.0 history kept");
assert(changelog.includes("## v1.6.1"), "changelog v1.6.1");
assert(readme.includes("streak") && readme.includes("Train with purpose."));
assert(devnotes.includes("v1.6.1") && devnotes.includes("POST_NOTIFICATIONS"));
assert(html.includes("Exercise data by RepDB (repdb.co)"), "attribution intact");
const imgDir = path.join(root, "app/src/main/assets/exercise-images");
assert(fs.readdirSync(imgDir).filter(f => f.endsWith(".webp")).length === 257,
  "257 RepDB assets");


/* ---- Live workout notification ---- */
const nameOf = id => ({ a: "Bench Press", b: "Incline Press", c: "Fly" })[id] || id;
const active = {
  name: "Push", startedAt: NOW - 45 * 60 * 1000 - 12000,
  items: [
    { exId: "a", sets: [{ done: true }, { done: true }, { done: true }, { done: true }] },
    { exId: "b", sets: [{ done: true }, { done: false }, { done: false }] },
    { exId: "c", sets: [{ done: false }, { done: false }] },
  ],
};
let live = app.computeLiveWorkout(active, NOW, nameOf);
assert.strictEqual(live.title, "Push");
assert.strictEqual(live.exercise, "Incline Press", "current = first incomplete exercise");
assert.strictEqual(live.exerciseIndex, 1);
assert.strictEqual(live.setIndex, 1, "current set = first incomplete set");
assert.strictEqual(live.doneSets, 5);
assert.strictEqual(live.totalSets, 9);
assert.strictEqual(live.nextExercise, "Fly");
assert.strictEqual(live.elapsedSec, 2712);
assert(live.body.includes("Exercise 2 of 3") && live.body.includes("Set 2 of 3")
  && live.body.includes("Next: Fly"), "live body: " + live.body);
assert.strictEqual(live.subText, "5/9 sets done");
// All sets done but not finished yet: points at last exercise, full progress
const allDone = JSON.parse(JSON.stringify(active));
allDone.items.forEach(it => it.sets.forEach(x => { x.done = true; }));
live = app.computeLiveWorkout(allDone, NOW, nameOf);
assert.strictEqual(live.doneSets, 9);
assert.strictEqual(live.exercise, "Fly");
// Empty workout (no exercises yet)
live = app.computeLiveWorkout({ name: "Workout", startedAt: NOW, items: [] }, NOW, nameOf);
assert.strictEqual(live.totalSets, 0);
assert(live.body.includes("Add an exercise"));
// Lifecycle decisions: start/update, finish/discard, toggles, permission
assert.strictEqual(app.liveWorkoutDecision(settings, active, "granted").action, "show");
assert.strictEqual(app.liveWorkoutDecision(settings, active, "granted").visible, true);
const denied = app.liveWorkoutDecision(settings, active, "denied");
assert.strictEqual(denied.action, "show", "denied permission still tracks workout");
assert.strictEqual(denied.visible, false, "denied permission hides notification only");
assert.strictEqual(app.liveWorkoutDecision(settings, null, "granted").action, "stop",
  "finish/discard stops live notification");
assert.strictEqual(app.liveWorkoutDecision(
  { enabled: true, liveWorkout: false }, active, "granted").action, "stop",
  "live toggle off stops it");
assert.strictEqual(app.liveWorkoutDecision(
  { enabled: false, liveWorkout: true }, active, "granted").action, "stop",
  "master toggle off stops it");
// Restore-on-restart: decision is pure from persisted active workout +
// settings, and JS force-syncs on load; native snapshot restores on boot
assert(html.includes("syncLiveWorkout(true)"), "restore sync on app load");
assert(html.includes("Live workout notification"), "settings toggle in Profile");
const svc = fs.readFileSync(path.join(root,
  "app/src/main/java/com/pyrah/app/WorkoutService.java"), "utf8");
for (const s2 of ["startForeground", "setOngoing(true)", "setProgress",
  "setUsesChronometer(true)", "START_STICKY", "open_screen", "workout"]) {
  assert(svc.includes(s2), `WorkoutService: ${s2}`);
}
assert(manifest.includes("WorkoutService")
  && manifest.includes('android:foregroundServiceType="specialUse"')
  && manifest.includes("PROPERTY_SPECIAL_USE_FGS_SUBTYPE"), "FGS declared specialUse");
assert(boot.includes("liveActive"), "boot restores live workout notification");
assert(notify.includes("updateLiveWorkout") && notify.includes("stopLiveWorkout")
  && notify.includes("liveActive"), "live snapshot persisted natively");
assert(main.includes("updateLiveWorkout") && main.includes("stopLiveWorkout"),
  "bridge live methods");
assert(html.includes("Workout complete"), "completion notification on finish");

console.log("ALL V1.6.0 TESTS PASS (streaks today-done/pending/missed/gaps/" +
  "backdated/longest, Mon-Sun weekly goal + active weeks, 8 milestones, " +
  "notification decisions + dedupe + toggles, permission flow, inexact " +
  "alarms + boot reschedule, live workout FGS notification lifecycle, " +
  "offline permissions, attribution)");
process.exit(0);
