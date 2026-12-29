/* Pyrah compatibility test (v2.0.0 clean break): fresh install starts
   with clean defaults, and an old-format exported backup JSON still
   imports with history/settings preserved.
   Run: node tests/compat.test.js */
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
global.document = {
  addEventListener() {},
  getElementById(id) { return els[id] || null; }
};
global.window = global;
global.scrollY = 0;
global.scrollTo = function (x, y) { global.scrollY = y; };

/* Fresh install: empty storage. */
const store = {};
global.localStorage = {
  getItem: k => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: k => { delete store[k]; }
};

const html = fs.readFileSync(
  path.join(__dirname, "..", "app/src/main/assets/index.html"), "utf8");
const js = html.match(/<script>([\s\S]*)<\/script>/)[1];
const tmp = path.join(__dirname, ".app-extracted-compat.js");
fs.writeFileSync(tmp, js);
const m = require(tmp);
fs.unlinkSync(tmp);

/* Fresh defaults */
const S = m.getState();
if (typeof click === "function") click("skipOnboardName"); /* v2.3 name prompt */
assert.strictEqual(m.LS_KEY, "pyrah_v1", "storage key pyrah_v1");
assert.deepStrictEqual(S.routines, [], "My Routines starts empty");
assert.deepStrictEqual(S.workouts, [], "no workout history on fresh install");
assert.strictEqual(S.settings.weeklyGoal, 4, "weekly goal default 4");
assert.strictEqual(S.settings.restAllowance, 1, "rest allowance default 1");
assert.strictEqual(S.active, null, "no active workout on fresh install");
assert(store.pyrah_v1, "state persisted under pyrah_v1");

/* Old-format exported backup (pre-v2.0.0 shape) still imports. */
const oldBackup = {
  version: 1,
  settings: { unit: "lb", rest: 120 },
  customExercises: [{ id: "custom:abc", name: "My Cable Y Raise",
    muscle: "Shoulders", equip: "Cable", secondary: "Traps", custom: true }],
  favorites: ["seed:barbell-squat"],
  routines: [{ id: "r1", name: "My Push", items: [
    { exId: "seed:barbell-bench-press", sets: 4, reps: 8, rest: 120 },
    { exId: "custom:abc", sets: 3, reps: 15, rest: 60 } ] }],
  workouts: [{ id: "w1", name: "Push", startedAt: 1767000000000,
    endedAt: 1767003600000, durationSec: 3600, notes: "good",
    items: [{ exId: "seed:barbell-bench-press", rest: 120, superset: null,
      note: "", sets: [{ type: "normal", weightKg: 60, reps: 8, rpe: "8", done: true }] }] }],
  measurements: [{ id: "m1", date: 1767000000000, weightKg: 70,
    waist: 80, chest: 95, arm: 35, thigh: 55 }],
  active: null
};
const imported = m.parseBackup(JSON.stringify(oldBackup));
assert.strictEqual(imported.settings.unit, "lb", "unit setting preserved on import");
assert.strictEqual(imported.settings.rest, 120, "rest setting preserved on import");
assert.strictEqual(imported.settings.weeklyGoal, 4, "weekly goal default filled on import");
assert.strictEqual(imported.settings.restAllowance, 1, "rest allowance default filled on import");
assert.strictEqual(imported.customExercises.length, 1, "custom exercise preserved on import");
assert.strictEqual(imported.favorites[0], "seed:barbell-squat", "favorite preserved on import");
assert.strictEqual(imported.routines[0].name, "My Push", "user routine preserved on import");
assert.strictEqual(imported.workouts.length, 1, "history preserved on import");
assert.strictEqual(imported.workouts[0].items[0].sets[0].weightKg, 60, "set data preserved on import");
assert.strictEqual(imported.measurements.length, 1, "measurements preserved on import");
assert.throws(() => m.parseBackup('{"version":2}'), /bad format/,
  "invalid backup rejected");
assert.throws(() => m.parseBackup("not json"), undefined,
  "non-JSON backup rejected");

console.log("ALL COMPAT TESTS PASS (fresh defaults, old backup JSON imports)");
process.exit(0);
