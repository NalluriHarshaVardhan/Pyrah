/* Pyrah navigation + UI regression tests (v1.3.0).
   Run: node tests/nav.test.js
   Covers the 2026-12-28 phone-test bugs:
   1. Exercise detail -> back lost list scroll position (jumped to top).
   2. Built-in routines showed no exercise photos.
   3. Back looped between pages and never closed the app.
   Minimal DOM stub; clicks go through the app's delegated handler. */
"use strict";
const fs = require("fs");
const path = require("path");
const assert = require("assert");

function fakeEl() {
  return { innerHTML: "", textContent: "", style: {}, value: "",
    classList: { add() {}, remove() {} } };
}
const els = {};
["app", "nav", "modal", "restbar", "toast", "hdr", "hdrsub", "hdrright"]
  .forEach(id => els[id] = fakeEl());
let clickHandler = null;
global.document = {
  addEventListener(type, fn) { if (type === "click") clickHandler = fn; },
  getElementById(id) { return els[id] || null; }
};
global.window = global;
global.scrollY = 0;
const scrollCalls = [];
global.scrollTo = function (x, y) { global.scrollY = y; scrollCalls.push(y); };
const store = {};
global.localStorage = {
  getItem: k => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: k => { delete store[k]; }
};

const html = fs.readFileSync(
  path.join(__dirname, "..", "app/src/main/assets/index.html"), "utf8");
const js = html.match(/<script>([\s\S]*)<\/script>/)[1];
const tmp = path.join(__dirname, ".app-extracted-nav.js");
fs.writeFileSync(tmp, js);
const m = require(tmp);
fs.unlinkSync(tmp);

function click(act, attrs) {
  attrs = attrs || {};
  const el = {
    getAttribute: k => (k === "data-act" ? act : (attrs[k] != null ? String(attrs[k]) : null)),
    closest() { return this; }
  };
  clickHandler({ target: el, stopPropagation() {} });
}
function firstId(act) {
  const match = els.app.innerHTML.match(
    new RegExp('data-act="' + act + '" data-id="([^"]+)"'));
  assert(match, "expected element with data-act=" + act);
  return match[1];
}
const screen = () => m.view.screen;
const stackScreens = () => m.navStack.map(e => e.screen).join(">");
function backUntilExit(max) {
  let n = 0;
  while (m.handleBack()) { n++; assert(n <= max, "back did not terminate (loop!) stack=" + stackScreens()); }
  return n;
}

/* --- v2.3 name onboarding on first open: skippable, no login --- */
assert(els.modal.innerHTML.includes("What should Pyrah call you?"),
  "first open asks name");
click("skipOnboardName");
assert.strictEqual(els.modal.innerHTML, "", "skip closes onboarding");

/* --- Bug 3a: Home -> back = exit --- */
assert.strictEqual(screen(), "home");
assert.strictEqual(m.handleBack(), false, "back at Home should exit");

/* --- Tabs are Hevy-style: Home / Workout / Exercises / Profile --- */
assert(els.nav.innerHTML.includes("Home") && els.nav.innerHTML.includes("Workout")
  && els.nav.innerHTML.includes("Exercises") && els.nav.innerHTML.includes("Profile"),
  "bottom tab bar should be Home/Workout/Exercises/Profile");
assert(!els.nav.innerHTML.includes("Routines") && !els.nav.innerHTML.includes("Stats")
  && !els.nav.innerHTML.includes("More"), "old tabs must be gone");

/* --- Bug 1: Exercises (scroll 800, filter set) -> detail -> back restores
       scroll + filter -> back = Home -> back = exit --- */
click("tab", { "data-v": "exercises" });
assert.strictEqual(screen(), "exercises");
assert(els.app.innerHTML.includes('loading="lazy"'), "list thumbnails lazy-load");
m.getFilter().muscle = "Chest"; m.getFilter().q = "bench";
global.scrollY = 800;
click("openExercise", { "data-id": "seed:dumbbell-bench-press" });
assert.strictEqual(screen(), "exerciseDetail");
assert.strictEqual(global.scrollY, 0, "detail opens at top");
assert(els.app.innerHTML.includes("START") && els.app.innerHTML.includes("FINISH")
  && els.app.innerHTML.includes("exercise-images/db-bench-press-start.webp")
  && els.app.innerHTML.includes("exercise-images/db-bench-press-peak.webp"),
  "detail should show START/FINISH RepDB photos");
assert(els.app.innerHTML.includes("Exercise data by RepDB (repdb.co)"),
  "detail photo caption should carry RepDB attribution");
assert(els.app.innerHTML.includes("How to perform") && els.app.innerHTML.includes("PR"),
  "detail should show how-to cues and PR stats");
assert(!/youtube/i.test(els.app.innerHTML), "detail must not link to YouTube");
global.scrollY = 300; // scrolled within detail
assert.strictEqual(m.handleBack(), true);
assert.strictEqual(screen(), "exercises", "back from detail returns to list");
assert.strictEqual(global.scrollY, 800,
  "BUG 1: list scroll position must be restored, got " + global.scrollY);
assert.strictEqual(m.getFilter().muscle, "Chest", "filter state preserved on back");
assert.strictEqual(m.getFilter().q, "bench", "search state preserved on back");
assert.strictEqual(m.handleBack(), true);
assert.strictEqual(screen(), "home", "back from tab root returns Home");
assert.strictEqual(m.handleBack(), false, "back at Home exits");
m.getFilter().muscle = "All"; m.getFilter().q = "";

/* --- Bug 2: Workout tab -> built-in routine -> photos on every row ->
       exercise detail -> back = routine (scroll kept) -> back = Workout
       -> back = Home -> back = exit --- */
click("tab", { "data-v": "workoutTab" });
assert.strictEqual(screen(), "workoutTab");
assert(els.app.innerHTML.includes("Start Empty Workout"), "Workout tab start button");
assert(els.app.innerHTML.includes("My Routines"), "My Routines section");
assert(els.app.innerHTML.includes("Built-in Routines"), "Built-in Routines section");
assert(els.app.innerHTML.includes("exercise-images/"),
  "routine cards should show exercise photo thumbnails");
click("openRoutine", { "data-id": "builtin:push" });
assert.strictEqual(screen(), "routineDetail");
const push = m.anyRoutineById("builtin:push");
const rowCount = (els.app.innerHTML.match(/data-act="openExercise"/g) || []).length;
assert.strictEqual(rowCount, push.items.length,
  "every built-in routine exercise row is tappable");
const thumbCount = (els.app.innerHTML.match(/class="exthumb"/g) || []).length;
assert.strictEqual(thumbCount, push.items.length,
  "BUG 2: every built-in routine row shows a photo thumbnail");
assert(els.app.innerHTML.includes("exercise-images/bench-press-peak.webp"),
  "built-in routine row shows RepDB photo");
global.scrollY = 450;
click("openExercise", { "data-id": "seed:barbell-bench-press" });
assert.strictEqual(screen(), "exerciseDetail");
assert.strictEqual(m.handleBack(), true);
assert.strictEqual(screen(), "routineDetail", "back returns to routine");
assert.strictEqual(global.scrollY, 450, "routine scroll restored");
assert.strictEqual(m.handleBack(), true);
assert.strictEqual(screen(), "workoutTab");
assert.strictEqual(m.handleBack(), true);
assert.strictEqual(screen(), "home");
assert.strictEqual(m.handleBack(), false, "exit after routine sequence");

/* --- Bug 3b: tab hopping x10 resets stack; back, back = exit --- */
const tabs = ["workoutTab", "exercises", "profile", "home"];
for (let i = 0; i < 10; i++) {
  click("tab", { "data-v": tabs[i % tabs.length] });
  assert.strictEqual(m.navStack.length, 1,
    "tab switch must reset stack to root, got " + stackScreens());
}
click("tab", { "data-v": "profile" });
assert.strictEqual(m.handleBack(), true);
assert.strictEqual(screen(), "home");
assert.strictEqual(m.handleBack(), false, "tab hopping then back back = exit");

/* --- Modal closes first, screen unchanged --- */
click("tab", { "data-v": "exercises" });
click("newCustomEx");
assert(els.modal.innerHTML.length > 0, "custom exercise modal should open");
assert.strictEqual(m.handleBack(), true);
assert.strictEqual(els.modal.innerHTML, "", "back closes modal");
assert.strictEqual(screen(), "exercises", "back with modal does not change screen");
m.handleBack();
assert.strictEqual(screen(), "home");

/* --- Picker: routine edit -> picker -> back cancels to editor (scroll kept);
       picker select adds and returns --- */
click("tab", { "data-v": "workoutTab" });
assert(els.app.innerHTML.includes("No routines yet"),
  "v1.4: My Routines starts empty with empty-state prompt");
click("newRoutine");
assert.strictEqual(screen(), "routineEdit");
click("pickForRoutine");
click("openExercise", { "data-id": "seed:barbell-bench-press" });
assert.strictEqual(screen(), "routineEdit", "picker add returns to editor");
assert(els.app.innerHTML.includes('class="exthumb"'),
  "routine editor rows show photo thumbnails");
const itemsBefore = m.getState().routines[0].items.length;
global.scrollY = 620;
click("pickForRoutine");
assert.strictEqual(screen(), "exercises");
assert.strictEqual(m.handleBack(), true);
assert.strictEqual(screen(), "routineEdit", "back cancels picker to routine editor");
assert.strictEqual(global.scrollY, 620, "editor scroll restored after picker");
click("pickForRoutine");
click("openExercise", { "data-id": "seed:cable-fly" });
assert.strictEqual(screen(), "routineEdit", "selecting in picker returns to editor");
assert.strictEqual(m.getState().routines[0].items.length, itemsBefore + 1,
  "picker selection added exercise");
assert.strictEqual(global.scrollY, 620, "editor scroll restored after picker select");
backUntilExit(4);
assert.strictEqual(screen(), "home");

/* --- Active workout: Hevy set table, rep counter modal, back -> Home
       (workout preserved, no loop), resume, finish --- */
click("tab", { "data-v": "workoutTab" });
click("startRoutine", { "data-id": "builtin:push" });
assert.strictEqual(screen(), "workout");
assert.strictEqual(stackScreens(), "home>workout");
assert(els.app.innerHTML.includes(">Prev<") && els.app.innerHTML.includes("RPE ⓘ") && els.app.innerHTML.includes("Reps")
  && els.app.innerHTML.includes("Finish") && els.app.innerHTML.includes("Add Set")
  && els.app.innerHTML.includes("Add Exercise"),
  "active workout has Hevy-style set table");
assert(els.app.innerHTML.includes('class="exthumb"'),
  "workout exercise cards show photo thumbnails");
click("setMenu", { "data-i": 0, "data-j": 0 });
assert(els.modal.innerHTML.includes("Rep Counter"), "set menu offers rep counter");
click("repCount", { "data-i": 0, "data-j": 0 });
assert(els.modal.innerHTML.includes("Rep counter"), "rep counter opens");
assert.strictEqual(m.handleBack(), true);
assert.strictEqual(els.modal.innerHTML, "", "back closes rep counter");
assert.strictEqual(screen(), "workout", "back from rep counter returns to workout");
assert.strictEqual(m.handleBack(), true);
assert.strictEqual(screen(), "home", "back from workout returns Home");
assert(els.app.innerHTML.includes("Workout in progress"),
  "active workout preserved after back");
assert.strictEqual(m.handleBack(), false,
  "BUG 3: back from Home exits instead of looping into workout");
click("resumeWorkout");
assert.strictEqual(screen(), "workout");
click("toggleSet", { "data-i": 0, "data-j": 0 });
assert(els.app.innerHTML.includes("setdone"), "completed set row highlighted");
click("finishWorkout");
assert(els.modal.innerHTML.includes("Workout complete"), "finish summary shows");
assert.strictEqual(m.handleBack(), true);
assert.strictEqual(els.modal.innerHTML, "");
assert.strictEqual(screen(), "home");

/* --- Profile -> history -> detail (photo rows) -> exercise detail ->
       back chain terminates --- */
click("tab", { "data-v": "profile" });
assert(els.app.innerHTML.includes("Statistics") && els.app.innerHTML.includes("History")
  && els.app.innerHTML.includes("How Pyrah Works")
  && els.app.innerHTML.includes("Motivation &amp; Notifications")
  && els.app.innerHTML.includes("Backup &amp; Recovery")
  && els.app.innerHTML.includes("Body Measurements"),
  "Profile grouped into short sections with sub-screens");
/* Profile sub-screens: notifications, backup, how-it-works, about */
/* Every Profile section row is tappable and navigates to its own
   dedicated page (not inline expand/collapse); back returns to
   Profile with scroll restored. */
for (const [v, txt] of [["profileYou", "What should Pyrah call you?"],
    ["profileTraining", "PR History"],
    ["stats", "Statistics"],
    ["history", "History"],
    ["calendar", "Training Calendar"],
    ["calculators", "Calculators"],
    ["measurements", "Body Measurements"],
    ["profileNotifications", "Streak-at-risk alert"],
    ["profileBackup", "Automatic local backup"],
    ["howItWorks", "Training streak"],
    ["profileAbout", "Exercise data by RepDB (repdb.co)"]]) {
  assert(els.app.innerHTML.includes('data-act="go" data-v="' + v + '"'),
    "profile row tappable: " + v);
  global.scrollY = 320;
  click("go", { "data-v": v });
  assert.strictEqual(screen(), v, "profile section opens own page: " + v);
  assert(els.app.innerHTML.includes(txt), v + " shows " + txt);
  assert.strictEqual(m.handleBack(), true);
  assert.strictEqual(screen(), "profile", "back from " + v + " returns Profile");
  assert.strictEqual(global.scrollY, 320,
    "profile scroll restored after " + v);
}
click("go", { "data-v": "history" });
assert.strictEqual(screen(), "history");
global.scrollY = 200;
click("openHistory", { "data-id": firstId("openHistory") });
assert.strictEqual(screen(), "historyDetail");
assert(els.app.innerHTML.includes('class="exthumb"'),
  "history detail rows show photo thumbnails");
click("openExercise", { "data-id": "seed:barbell-bench-press" });
assert.strictEqual(screen(), "exerciseDetail");
assert.strictEqual(m.handleBack(), true);
assert.strictEqual(screen(), "historyDetail");
assert.strictEqual(m.handleBack(), true);
assert.strictEqual(screen(), "history");
assert.strictEqual(global.scrollY, 200, "history scroll restored");
backUntilExit(3);
assert.strictEqual(screen(), "home");
assert.strictEqual(m.handleBack(), false);

/* --- Bug 3 proof: long random-ish navigation always terminates --- */
let seed = 42;
const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
for (let round = 0; round < 60; round++) {
  const moves = 1 + Math.floor(rnd() * 12);
  for (let i = 0; i < moves; i++) {
    const r = rnd();
    if (r < 0.35) click("tab", { "data-v": tabs[Math.floor(rnd() * 4)] });
    else if (r < 0.55) m.go("exerciseDetail", { exerciseId: "seed:barbell-squat" });
    else if (r < 0.7) m.go("routineDetail", { routineId: "builtin:legs" });
    else if (r < 0.85) m.go("history");
    else m.handleBack();
    assert(m.navStack.length <= 40, "stack must stay bounded");
  }
  const depth = m.navStack.length;
  const presses = backUntilExit(depth + 2);
  assert(presses <= depth + 1,
    "exit within stack depth: depth=" + depth + " presses=" + presses);
  assert.strictEqual(screen(), "home");
  assert.strictEqual(m.handleBack(), false);
}

console.log("ALL NAV TESTS PASS (scroll restore, routine photos, empty My Routines, " +
  "tab roots, modal/picker, workout preserved, back always terminates)");
process.exit(0);
