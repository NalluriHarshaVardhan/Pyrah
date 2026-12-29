/* Pyrah v1.4.0 regression tests (2026-12-28 screenshot feedback):
   1. Rest timer between sets overlapped UI.
   2. Delete option for My Routines.
   3. My Routines starts empty (migration removes untouched seeded routines).
   4. Duplicate photo button (top-right of workout card) removed.
   5. Red / black / white theme.
   Run: node tests/v14.test.js */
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
const bodyClasses = new Set();
let clickHandler = null;
global.document = {
  addEventListener(type, fn) { if (type === "click") clickHandler = fn; },
  getElementById(id) { return els[id] || null; },
  body: { classList: {
    add: c => bodyClasses.add(c),
    remove: c => bodyClasses.delete(c),
    contains: c => bodyClasses.has(c)
  } }
};
global.window = global;
global.scrollY = 0;
global.scrollTo = function (x, y) { global.scrollY = y; };
const store = {};
global.localStorage = {
  getItem: k => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: k => { delete store[k]; }
};

const html = fs.readFileSync(
  path.join(__dirname, "..", "app/src/main/assets/index.html"), "utf8");
const js = html.match(/<script>([\s\S]*)<\/script>/)[1];
const tmp = path.join(__dirname, ".app-extracted-v14.js");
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
const screen = () => m.view.screen;

/* --- 3a. Fresh install: My Routines empty, empty states with actions --- */
if (typeof click === "function") click("skipOnboardName"); /* v2.3 name prompt */
assert.strictEqual(m.getState().routines.length, 0,
  "fresh install must have zero My Routines");
assert.strictEqual(m.defaultState().routines.length, 0,
  "defaultState routines must be empty");
assert(els.app.innerHTML.includes("No routines yet")
  && els.app.innerHTML.includes("Create Routine")
  && els.app.innerHTML.includes("Browse Built-in Routines"),
  "Home empty state prompts create / pick built-in");
click("tab", { "data-v": "workoutTab" });
assert(els.app.innerHTML.includes("No routines yet")
  && els.app.innerHTML.includes('data-act="newRoutine"')
  && els.app.innerHTML.includes('data-act="scrollBuiltins"')
  && els.app.innerHTML.includes('id="builtins"'),
  "Workout tab empty state with Create + Browse Built-in actions");
assert(els.app.innerHTML.includes("Built-in Routines"),
  "built-in routines still offered");
assert(!els.app.innerHTML.includes('data-act="routineMenu"'),
  "built-in routine cards have no delete/menu button");

/* --- 3b. Migration: untouched seeded trio removed; edited / renamed /
       user-created / duplicate-copy routines preserved; runs once --- */
const trio = m.starterRoutines();
const dupCopy = m.starterRoutines()[0];           // second exact "Push"
const edited = m.starterRoutines()[2];            // "Legs" but user-edited
edited.items[0].sets = 5;
const renamed = m.starterRoutines()[1];           // "Pull" renamed by user
renamed.name = "My Pull Day";
const mine = { id: "u1", name: "Arms Blast", source: "user",
  items: [{ exId: "seed:barbell-curl", sets: 3, reps: 12, rest: 60 }] };
const copied = { id: "u2", name: "Upper Body", source: "builtin:builtin:upper",
  items: m.BUILTIN_ROUTINES[3].items };
const legacy = { version: 1, routines: trio.concat([dupCopy, edited, renamed, mine, copied]) };
m.migrateState(legacy);
assert.deepStrictEqual(legacy.routines.map(r => r.name),
  ["Push", "Legs", "My Pull Day", "Arms Blast", "Upper Body"],
  "migration removes only the untouched seeded Push/Pull/Legs");
assert.strictEqual(legacy.migrations.v14EmptyRoutines, true, "migration flag set");
m.migrateState(legacy);
assert.strictEqual(legacy.routines.length, 5, "migration is one-time (no-op after flag)");

/* --- 2. Delete routine: card menu + confirm (name shown) + detail --- */
click("newRoutine");
assert.strictEqual(screen(), "routineEdit");
assert.strictEqual(m.getState().routines.length, 1);
m.handleBack();
assert.strictEqual(screen(), "workoutTab");
const rid = m.getState().routines[0].id;
assert(els.app.innerHTML.includes('data-act="routineMenu" data-id="' + rid + '"'),
  "My Routines card has a menu button");
click("routineMenu", { "data-id": rid });
assert(els.modal.innerHTML.includes("Delete Routine"), "card menu offers Delete");
click("delRoutine", { "data-id": rid });
assert(els.modal.innerHTML.includes("Delete routine") && els.modal.innerHTML.includes("New Routine"),
  "confirm dialog shows routine name");
click("closeModal"); /* "No, keep" */
assert.strictEqual(m.getState().routines.length, 1, "cancel keeps routine");
click("routineMenu", { "data-id": rid });
click("delRoutine", { "data-id": rid });
click("confirmYes");
assert.strictEqual(m.getState().routines.length, 0, "confirm deletes routine");
assert.strictEqual(screen(), "workoutTab", "delete from card stays on Workout tab");
assert(els.app.innerHTML.includes("No routines yet"), "empty state returns after delete");

/* delete from routine detail pops back safely */
click("copyRoutine", { "data-id": "builtin:push" });
assert.strictEqual(screen(), "routineDetail");
assert.strictEqual(m.getState().routines.length, 1, "copy adds to My Routines");
assert(m.getState().routines[0].source, "copied routine tagged with source");
click("delRoutine", { "data-id": m.getState().routines[0].id });
assert(els.modal.innerHTML.includes("Delete routine") && els.modal.innerHTML.includes("Push"),
  "detail delete confirm shows name");
click("confirmYes");
assert.strictEqual(m.getState().routines.length, 0, "detail delete removes routine");
assert.strictEqual(screen(), "workoutTab", "back-safe: detail delete pops to Workout tab");

/* built-in routines cannot be deleted */
click("delRoutine", { "data-id": "builtin:push" });
assert(els.toast.textContent.includes("cannot be deleted"),
  "built-in delete is refused with a message");
assert.strictEqual(els.modal.innerHTML, "", "no confirm dialog for built-in");

/* --- 4. Duplicate photo button removed; thumbnail/name still open form --- */
assert(!html.includes("🖼"), "no framed-picture emoji button anywhere in app");
click("startRoutine", { "data-id": "builtin:legs" });
assert.strictEqual(screen(), "workout");
assert(!/iconbtn" data-act="formGuide"/.test(els.app.innerHTML),
  "workout card has no duplicate top-right photo button");
const legItems = m.getState().active.items.length;
const formTargets = (els.app.innerHTML.match(/data-act="formGuide"/g) || []).length;
assert.strictEqual(formTargets, legItems * 2,
  "thumbnail + name remain tappable form-guide targets");
click("formGuide", { "data-id": "seed:lying-leg-curl" });
assert(els.modal.innerHTML.includes("Lying Leg Curl")
  && els.modal.innerHTML.includes("exercise-images/leg-curl-start.webp"),
  "form guide opens START/FINISH photos from thumbnail tap");
click("closeModal");

/* --- 1. Rest timer: layout offsets + content padding class toggling --- */
assert(html.includes("--tabbar-h:64px"), "tab bar height is a single CSS var");
assert(/nav\{[^}]*height:calc\(var\(--tabbar-h\)/.test(html),
  "nav height derives from --tabbar-h");
assert(/#restbar\{[^}]*bottom:calc\(var\(--tabbar-h\) \+ env\(safe-area-inset-bottom\) \+ 10px\)/.test(html),
  "rest bar sits above the tab bar with safe spacing");
assert(/#restbar\{[^}]*z-index:40/.test(html) && /nav\{[^}]*z-index:30/.test(html)
  && /\.modal\{[^}]*z-index:50/.test(html),
  "z-index order: nav 30 < restbar 40 < modal 50");
assert(/#restbar\{[^}]*flex-wrap:nowrap/.test(html),
  "timer is a single nowrap row (v1.4.1: wrap caused the stacked/overlapped bar)");
assert(html.includes("body.rest-active{padding-bottom:calc(var(--tabbar-h)"),
  "content gets bottom padding while timer is active");
m.startRest(90);
assert.strictEqual(els.restbar.style.display, "flex", "timer bar shows");
assert(bodyClasses.has("rest-active"), "body padding class on while timer runs");
assert(els.restbar.innerHTML.includes("restSkip")
  && els.restbar.innerHTML.includes("restPlus")
  && els.restbar.innerHTML.includes("restMinus")
  && els.restbar.innerHTML.includes("restPause"),
  "timer controls present and tappable");
m.stopRest();
assert.strictEqual(els.restbar.style.display, "none", "timer bar hides on stop");
assert(!bodyClasses.has("rest-active"), "body padding class removed on stop");
/* completing a set starts the timer with padding reserved */
click("toggleSet", { "data-i": 0, "data-j": 0 });
assert(bodyClasses.has("rest-active"), "set completion starts timer + padding");
click("restSkip");
assert(!bodyClasses.has("rest-active"), "skip clears timer + padding");

/* --- 5. Red / black / white theme --- */
["#0a84ff", "#64b5ff", "#30d158", "#ff9f0a", "#bf5af2", "#0d2b18", "#0a2a4d",
 "var(--grn)", "var(--blu)", "var(--orange)", "rgba(48,209,88"].forEach(hex => {
  assert(!html.includes(hex), "old accent must be gone: " + hex);
});
assert(html.includes("--bg:#0a0a0b") && html.includes("--txt:#f5f2f0")
  && html.includes("--acc:#e5484d"), "Refined Ember bg, off-white text, crimson accent vars");
assert(/\.check\.on\{background:var\(--acc\)/.test(html),
  "completed check is red-filled");
assert(html.includes("tr.setdone td{background:rgba(229,72,77,.16)}"),
  "completed set row has red tint");
assert(/nav button\.on\{color:var\(--acc\)\}/.test(html), "active tab is red");
assert(/\.chip\.on\{background:var\(--acc\)/.test(html), "selected chip is red");
assert(/#restbar\{[^}]*border:1px solid var\(--acc\)/.test(html),
  "timer bar has red accent border");
assert(/Pyrah v2\.4\.1/.test(html), "version string present");

console.log("ALL V1.4 TESTS PASS (timer layout, routine delete, empty My Routines " +
  "+ migration, duplicate photo button removed, red/black/white theme)");
process.exit(0);
