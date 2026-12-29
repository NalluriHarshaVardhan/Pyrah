/* Pyrah v2.3.0 tests: levels/XP (training only), PR celebration +
   history, smart contextual messages, GitHub-style training calendar.
   Run: node tests/v220.test.js */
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
const receiver = read("app/src/main/java/com/pyrah/app/ReminderReceiver.java");
const script = html.split("<script>")[1].split("</script>")[0];
global.window = {};
global.document = { addEventListener() {}, getElementById: () => null };
const tmp = path.join(__dirname, "_v220_app.js");
fs.writeFileSync(tmp, script);
let app;
try { app = require(tmp); } finally { fs.unlinkSync(tmp); }

const DAY = 864e5;
const base = new Date("2026-12-01T10:00:00").getTime(); // Tuesday
function W(id, dayOffset, items, durationSec) {
  return { id, name: "Push", startedAt: base + dayOffset * DAY,
    durationSec: durationSec || 3600, items };
}
function item(exId, sets) {
  return { exId, sets: sets.map(s => ({ type: s[2] || "normal",
    weightKg: s[0], reps: s[1], done: s[3] !== false })) };
}
const BENCH = "seed:barbell-bench-press";

/* ---- Levels: opening app / no training = 0 XP, Level 1 Spark ---- */
let lv = app.computeLevel([], 4, 1);
assert.strictEqual(lv.xp, 0, "no training = 0 XP (opening app earns nothing)");
assert.strictEqual(lv.level, 1);
assert.strictEqual(lv.name, "Spark");
assert.strictEqual(lv.progressPct, 0);
assert.strictEqual(lv.xpToNext, 150);
/* Workout with no completed sets earns nothing */
lv = app.computeLevel([W("x", 0, [item(BENCH, [[100, 5, "normal", false]])])], 4, 1);
assert.strictEqual(lv.xp, 0, "unfinished workout earns no XP");
/* One session: 50 + 4 working sets x2 = 58 (warm-up excluded) */
const one = [W("a", 0, [item(BENCH, [[40, 8, "warmup"], [80, 8], [80, 8], [80, 7], [80, 6]])])];
lv = app.computeLevel(one, 4, 1);
assert.strictEqual(lv.breakdown.sessionXp, 50);
assert.strictEqual(lv.breakdown.setXp, 8, "warm-up set earns no XP");
assert.strictEqual(lv.xp, 58);
/* Set XP capped at 30 sets/session */
const manySets = [W("a", 0, [item(BENCH,
  Array.from({ length: 50 }, () => [60, 10]))])];
assert.strictEqual(app.computeLevel(manySets, 4, 1).breakdown.setXp, 60,
  "set XP capped at 30 sets");
/* Weekly goal XP: 4 sessions same Mon-Sun week, goal 4 */
const week = [0, 1, 3, 5].map((d, i) =>
  W("w" + i, d, [item(BENCH, [[80, 8]])]));
lv = app.computeLevel(week, 4, 1);
assert.strictEqual(lv.breakdown.goalWeeks, 1);
assert.strictEqual(lv.breakdown.goalXp, 40);
/* Thresholds increasing, level-up boundary exact */
for (let i = 1; i < app.LEVEL_THRESHOLDS.length; i++)
  assert(app.LEVEL_THRESHOLDS[i] > app.LEVEL_THRESHOLDS[i - 1],
    "thresholds increase");
assert.strictEqual(app.levelForXp(149).level, 1);
assert.strictEqual(app.levelForXp(150).level, 2, "150 XP = Level 2");
assert.strictEqual(app.levelForXp(150).name, "Ember");
assert.strictEqual(app.levelForXp(400).level, 3);
assert.strictEqual(app.levelForXp(225).progressPct, 30, "progress bar %");
assert(app.levelForXp(99999).level > 10, "levels continue past 10");
/* Deleting/backdating recomputes: XP is derived */
const two = one.concat([W("b", 2, [item(BENCH, [[85, 8], [85, 8]])])]);
assert(app.computeLevel(two, 4, 1).xp > app.computeLevel(one, 4, 1).xp);

/* ---- PR detection ---- */
const prior = [W("p1", 0, [item(BENCH, [[80, 8], [80, 8], [80, 6]])])];
/* baseline: first session never a PR */
assert.deepStrictEqual(app.detectPRsForWorkout(prior[0], []), [],
  "first-ever session is baseline, not PR");
/* heavier + more volume + higher 1RM */
let prs = app.detectPRsForWorkout(
  W("p2", 2, [item(BENCH, [[90, 8], [90, 8]])]), prior,
  () => "Barbell Bench Press");
let byType = Object.fromEntries(prs.map(e => [e.type, e]));
assert(byType.weight, "weight PR");
assert.strictEqual(byType.weight.prev, 80);
assert.strictEqual(byType.weight.value, 90);
assert.strictEqual(byType.weight.pct, 12.5, "% improvement");
assert(byType.est1rm, "estimated 1RM PR");
/* volume: prior 80*22=1760, new 90*16=1440 -> NOT a volume PR */
assert(!byType.volume, "lower volume is not a PR");
/* reps at top weight */
prs = app.detectPRsForWorkout(
  W("p3", 2, [item(BENCH, [[80, 10]])]), prior, () => "Bench");
byType = Object.fromEntries(prs.map(e => [e.type, e]));
assert(byType.reps && byType.reps.prev === 8 && byType.reps.value === 10,
  "reps-at-top-weight PR");
assert.strictEqual(byType.reps.pct, 25);
/* equal performance is not a PR; warm-ups ignored */
assert.deepStrictEqual(app.detectPRsForWorkout(
  W("p4", 2, [item(BENCH, [[120, 1, "warmup"], [80, 8]])]), prior), [],
  "equal/warm-up performance is not a PR");
/* bodyweight reps PR */
const PU = "seed:push-up";
const bwPrior = [W("b1", 0, [item(PU, [[0, 15], [0, 12]])] )];
prs = app.detectPRsForWorkout(W("b2", 2, [item(PU, [[0, 20]])]), bwPrior,
  () => "Push-Up");
assert(prs.some(e => e.type === "reps" && e.value === 20),
  "bodyweight reps PR");
/* history derivation + dedupe */
const hist = app.derivePRHistory(prior.concat([
  W("p2", 2, [item(BENCH, [[90, 8], [90, 8]])]),
  W("p5", 4, [item(BENCH, [[95, 5]])])
]), () => "Bench");
assert(hist.length >= 3, "PR history derived across sessions");
assert(hist.every(e => e.id && e.date && e.label), "history fields");
const merged = app.mergePRHistory(hist, hist);
assert.strictEqual(merged.length, hist.length, "merge dedupes by id");
/* multiple exercises PR in one workout */
const multi = app.detectPRsForWorkout(W("m", 2, [
  item(BENCH, [[90, 8]]),
  item("seed:barbell-squat", [[120, 5]])
]), prior.concat([W("s1", 0, [item("seed:barbell-squat", [[100, 5]])])]),
  id => id);
assert(new Set(multi.map(e => e.exId)).size === 2,
  "multiple PR exercises in one workout");
/* PR XP: 25 per derived PR */
lv = app.computeLevel(prior.concat([
  W("p2", 2, [item(BENCH, [[90, 8], [90, 8]])])]), 4, 1);
assert.strictEqual(lv.breakdown.prXp, lv.breakdown.prCount * 25);
assert(lv.breakdown.prCount > 0);

/* ---- Smart messages: exact strings ---- */
assert.strictEqual(app.finishMessage({ isFirst: true }),
  "Your journey has started.");
assert.strictEqual(app.finishMessage({ prCount: 2 }),
  "Stronger than your previous best.");
assert.strictEqual(app.finishMessage({ weeklyGoalHit: true }),
  "You kept your commitment.");
assert.strictEqual(app.finishMessage({ returnedAfterBreak: true }),
  "Welcome back. Start where you are.");
assert.strictEqual(app.smartMessage({ event: "missed" }),
  "One missed session doesn't erase progress.");
const NOW = new Date("2026-12-28T18:00:00").getTime();
function motAt(offsets) {
  return app.computeMotivation(offsets.map((d, i) => ({
    startedAt: NOW + d * DAY })), NOW, 4, 1);
}
assert.strictEqual(app.motivationLine(motAt([-3, -5]), NOW),
  "One missed session doesn't erase progress.",
  "just-missed due day message");
assert.strictEqual(app.motivationLine(motAt([-10, -12]), NOW),
  "Welcome back. Start where you are.", "returned after break message");
assert(app.motivationLine(motAt([-1]), NOW).toLowerCase().includes("rest"),
  "rest day message");
assert(app.motivationLine(motAt([-2]), NOW).includes("training day"),
  "due day message");
assert(!html.includes("Keep going!"), "no generic Keep going");
assert(!receiver.includes("Keep going"), "no generic reminder copy");
assert(receiver.includes("One missed session doesn't erase progress."),
  "native missed-session message");
assert(receiver.includes("Welcome back. Start where you are."),
  "native returned-after-break message");

/* ---- Calendar classification ---- */
/* Dec 2026: train Mon 7, rest Tue 8, train Wed 9, rest Thu 10,
   due Fri 11 missed, break Sat 12..., train Mon 21 (backdated ok) */
function calW(day, dur) {
  return { id: "c" + day, name: "Push",
    startedAt: new Date(2026, 11, day, 10).getTime(),
    durationSec: dur || 3600,
    items: [item(BENCH, [[80, 8], [80, 8]])] };
}
const calWorkouts = [calW(21, 1800), calW(7, 3600), calW(9, 2700)];
const calNow = new Date(2026, 11, 22, 12).getTime();
const cal = app.computeCalendar(calWorkouts, 2026, 11, calNow, 1);
const cells = {};
cal.weeks.flat().forEach(c => { if (c.inMonth) cells[c.day] = c; });
assert.strictEqual(cells[7].status, "workout");
assert.strictEqual(cells[7].intensity, 4, "60min = intensity 4");
assert.strictEqual(cells[8].status, "rest", "rest within allowance");
assert.strictEqual(cells[9].status, "workout");
assert.strictEqual(cells[10].status, "rest");
assert.strictEqual(cells[11].status, "missed", "due day missed");
assert.strictEqual(cells[12].status, "break", "after missed = break, not guilt");
assert.strictEqual(cells[21].status, "workout", "backdated workout shows");
assert.strictEqual(cells[22].isToday, true);
assert.notStrictEqual(cells[22].status, "missed", "today never missed");
assert.strictEqual(cells[25].status, "future");
assert.strictEqual(cells[1].status, "empty", "before first workout not missed");
assert.strictEqual(cells[7].durationSec, 3600);
assert.strictEqual(cells[7].workouts[0].name, "Push", "workout type/name");
assert.strictEqual(cal.summary.workoutDays, 3);
assert.strictEqual(cal.summary.missedDays, 1);
assert.strictEqual(cal.summary.restDays, 3, "incl. today as last rest day");
assert.strictEqual(cal.summary.consistencyPct, 75);
const heat = app.computeHeatmap(calWorkouts, calNow, 1, 26);
assert.strictEqual(heat.length, 26 * 7, "26-week heatmap");
assert(heat.some(c => c.status === "workout"));
/* allowance 2: two rest days, due on third */
const cal2 = app.computeCalendar([calW(7)], 2026, 11,
  new Date(2026, 11, 20, 12).getTime(), 2);
const cells2 = {};
cal2.weeks.flat().forEach(c => { if (c.inMonth) cells2[c.day] = c; });
assert.strictEqual(cells2[8].status, "rest");
assert.strictEqual(cells2[9].status, "rest");
assert.strictEqual(cells2[10].status, "missed");

/* ---- Migration from v2.1 data + backup round-trip ---- */
const old = app.defaultState();
delete old.prHistory;
old.workouts = prior.concat([
  W("p2", 2, [item(BENCH, [[90, 8], [90, 8]])])]);
const migrated = app.migrateState(JSON.parse(JSON.stringify(old)));
assert(Array.isArray(migrated.prHistory) && migrated.prHistory.length > 0,
  "v2.1 data gains derived PR history");
const payload = app.backupPayload(migrated, NOW);
assert(Array.isArray(payload.prHistory), "backup includes PR history");
const restored = app.parseBackup(JSON.stringify(payload));
assert.strictEqual(restored.prHistory.length, migrated.prHistory.length,
  "PR history survives backup import");
assert.strictEqual(app.backupPreview(payload).prs,
  migrated.prHistory.length, "backup preview counts PRs");
assert.throws(() => app.parseBackup(JSON.stringify(
  { version: 1, workouts: [], routines: [], prHistory: "nope" })),
  "corrupt prHistory rejected");
const fresh = app.defaultState();
assert.deepStrictEqual(fresh.prHistory, [], "fresh state empty PR history");

/* ---- UI / copy / identity ---- */
for (const needle of ["levelCardHtml", "pr-celebrate", "pr-trophy",
  "prefers-reduced-motion", "Training Calendar", "calgrid", "heatwrap",
  "PR History", "XP earned", "Level up", "previous",
  "Opening the app earns nothing", "Your journey has started.",
  "Stronger than your previous best.",
  "One missed session doesn't erase progress.",
  "You kept your commitment.", "Welcome back. Start where you are."])
  assert(html.toLowerCase().includes(needle.toLowerCase()),
    "UI/copy present: " + needle);
assert(manifest.includes('android:versionCode="22"'), "versionCode 22");
assert(manifest.includes('android:versionName="2.4.1"'), "versionName 2.4.1");
assert(manifest.includes('package="com.pyrah.app"'), "package unchanged");
assert(manifest.includes('android:allowBackup="false"'), "allowBackup false");
assert(!manifest.includes("android.permission.INTERNET"), "no internet permission");
assert(html.includes("Pyrah v2.4.1"), "footer v2.4.1");
assert(html.includes("Exercise data by RepDB (repdb.co)"), "attribution");
assert(changelog.includes("## v2.3.0"), "changelog v2.3.0");
for (const doc of [readme, devnotes])
  for (const needle of ["Level", "XP", "personal record", "Training Calendar"])
    assert(doc.toLowerCase().includes(needle.toLowerCase()),
      "docs mention " + needle);

console.log("ALL V2.3.0 TESTS PASS (levels/XP training-only, PR detect/" +
  "celebrate/history, smart messages exact, calendar heatmap+month, " +
  "migration/backup, identity/permissions)");

process.exit(0);
