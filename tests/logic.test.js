/* Pyrah pure-logic tests. Run: node tests/logic.test.js */
"use strict";
const fs = require("fs");
const path = require("path");
const assert = require("assert");

// Minimal DOM stubs so the app script loads under Node.
global.document = { addEventListener() {}, getElementById() { return null; } };
global.window = global;

const html = fs.readFileSync(
  path.join(__dirname, "..", "app/src/main/assets/index.html"), "utf8");
const js = html.match(/<script>([\s\S]*)<\/script>/)[1];
const tmp = path.join(__dirname, ".app-extracted.js");
fs.writeFileSync(tmp, js);
const m = require(tmp);
fs.unlinkSync(tmp);

// Exercise library
assert(m.SEED.length >= 160, "expected >=160 exercises, got " + m.SEED.length);
const names = m.SEED.map(e => e.name);
assert.strictEqual(new Set(names).size, names.length, "duplicate exercise names");
["Chest","Back","Legs","Shoulders","Arms","Core","Cardio","Full Body"].forEach(muscle =>
  assert(m.SEED.some(e => e.muscle === muscle), "missing muscle group " + muscle));

// 1RM / volume / units
assert(Math.abs(m.est1RM(100, 1) - 100) < 1e-9);
assert(Math.abs(m.est1RM(100, 30) - 200) < 1e-9);
assert.strictEqual(m.setVolumeKg(60, 10), 600);
assert(Math.abs(m.lbToKg(m.kgToLb(80)) - 80) < 1e-9);
assert(Math.abs(m.kgToLb(100) - 220.46) < 0.01);

// Progressive overload rule
let s = m.overloadSuggestion([{ weightKg: 60, reps: 12 }]);
assert.strictEqual(s.weightKg, 62.5); assert.strictEqual(s.reps, 8);
s = m.overloadSuggestion([{ weightKg: 60, reps: 9 }]);
assert.strictEqual(s.weightKg, 60); assert.strictEqual(s.reps, 10);
s = m.overloadSuggestion([{ weightKg: 60, reps: 5 }]);
assert.strictEqual(s.weightKg, 60); assert.strictEqual(s.reps, 5);

// Plate + warm-up calculators
const p = m.platePlan(100, 20, [25, 20, 15, 10, 5, 2.5, 1.25]);
assert.strictEqual(p.perSide, 40);
assert.strictEqual(p.leftover, 0);
assert.deepStrictEqual(p.plates, [{ plate: 25, count: 1 }, { plate: 15, count: 1 }]);
assert.deepStrictEqual(m.warmupPlan(100).map(x => x.weightKg), [40, 60, 80]);

// Exercise illustrations: every seed exercise maps to a specific pose
// template (no generic fallbacks) and renders valid START/FINISH SVG.
const generic = [], badSvg = [];
m.SEED.forEach(e => {
  const info = m.poseForExercise(e);
  if (info.generic) generic.push(e.name);
  if (!m.POSE_TEMPLATES[info.template]) badSvg.push(e.name + ": missing template " + info.template);
  const svg = m.exerciseSvg(e), thumb = m.exerciseSvg(e, true);
  if (!svg.startsWith("<svg") || svg.length < 800 || !svg.includes("START") || !svg.includes("FINISH"))
    badSvg.push(e.name + ": bad detail svg");
  if (!thumb.startsWith("<svg") || thumb.length < 400) badSvg.push(e.name + ": bad thumbnail svg");
  if (/NaN|undefined/.test(svg)) badSvg.push(e.name + ": NaN/undefined in svg");
});
assert.deepStrictEqual(generic, [], "seed exercises on generic fallback: " + generic.join(", "));
assert.deepStrictEqual(badSvg, [], "illustration problems: " + badSvg.join("; "));
assert(Object.keys(m.POSE_TEMPLATES).length >= 60, "expected >=60 pose templates");
// Custom exercise with unknown name still gets a sensible illustration.
const customSvg = m.exerciseSvg({name:"My Weird Move",muscle:"Legs",equip:"Cable",secondary:"",custom:true});
assert(customSvg.startsWith("<svg") && customSvg.includes("START"));

console.log("ALL LOGIC TESTS PASS (" + m.SEED.length + " exercises, " +
  Object.keys(m.POSE_TEMPLATES).length + " pose templates, 166/166 mapped, 0 generic fallbacks)");
process.exit(0);

