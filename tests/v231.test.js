/* Pyrah v2.4.1 tests: 3-set default, readable set table, RPE explainer.
   Run: node tests/v231.test.js */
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
const script = html.split("<script>")[1].split("</script>")[0];
global.window = {};
global.document = { addEventListener() {}, getElementById: () => null };
const tmp = path.join(__dirname, "_v231_app.js");
fs.writeFileSync(tmp, script);
let app;
try { app = require(tmp); } finally { fs.unlinkSync(tmp); }

/* ---- Version ---- */
assert(manifest.includes('android:versionCode="22"'), "versionCode 22");
assert(manifest.includes('android:versionName="2.4.1"'), "versionName 2.4.1");
assert(html.includes("Pyrah v2.4.1"), "footer v2.4.1");
assert(changelog.includes("## v2.3.1"), "changelog v2.3.1");
assert(!manifest.includes("android.permission.INTERNET"), "still offline, no INTERNET permission");

/* ---- 3 sets by default everywhere ---- */
assert.strictEqual(app.DEFAULT_SETS, 3, "DEFAULT_SETS=3");
assert.strictEqual(app.defaultSets().length, 3, "defaultSets() = 3 sets");
app.BUILTIN_ROUTINES.forEach(r => r.items.forEach(it =>
  assert.strictEqual(it.sets, 3, r.name + " exercise defaults to 3 sets")));
app.starterRoutines().forEach(r => r.items.forEach(it =>
  assert.strictEqual(it.sets, 3, "starter " + r.name + " = 3 sets")));
/* Add paths use the constant, not a hard-coded 4 */
assert(html.includes("sets:DEFAULT_SETS"), "routine add uses DEFAULT_SETS");
assert(html.includes("sets:defaultSets()"), "workout add uses defaultSets()");
assert(!/sets:\[newSet\(\),newSet\(\),newSet\(\),newSet\(\)\]/.test(html),
  "no 4-set default array");
/* Existing user data untouched: migration keeps user routines as-is */
let st = app.defaultState();
st.routines = [{ id: "u1", name: "Mine", source: "user",
  items: [{ exId: "seed:lat-pulldown", sets: 4, reps: 10, rest: 90 }] }];
st.migrations = { v14EmptyRoutines: true };
const mig = app.migrateState(JSON.parse(JSON.stringify(st)));
assert.strictEqual(mig.routines[0].items[0].sets, 4,
  "existing 4-set user routine unchanged");

/* ---- Readable set table geometry ---- */
assert(html.includes("table-layout:fixed"), "fixed table layout");
assert(html.includes("border-spacing:4px 3px"), "cell spacing");
const cols = [...html.matchAll(/<col style="width:(\d+)%">/g)].map(m => +m[1]);
assert.deepStrictEqual(cols, [11, 15, 21, 16, 15, 13, 9], "colgroup %");
assert.strictEqual(cols.reduce((a, b) => a + b, 0), 100, "cols sum 100%");
assert(/td input,td select\{[^}]*font-size:17px[^}]*font-weight:700/.test(html),
  "inputs 17px bold");
assert(html.includes(".wcard{padding:14px 12px}"), "workout card padding");
/* Geometry at phone widths: main padding 16*2 + card padding 12*2 = 56.
   KG column must fit "102.5" at 17px bold (~48px text + 4px padding). */
for (const vw of [320, 360, 430]) {
  const tableW = vw - 56;
  const kg = tableW * cols[2] / 100, reps = tableW * cols[3] / 100,
        rpe = tableW * cols[4] / 100, prev = tableW * cols[1] / 100,
        check = tableW * cols[5] / 100;
  assert(kg >= 52, vw + "px: KG col " + kg.toFixed(0) + "px fits 102.5");
  assert(reps >= 40, vw + "px: REPS col readable");
  assert(rpe >= 38, vw + "px: RPE col readable");
  assert(prev >= 38, vw + "px: Prev col readable");
  assert(check >= 34, vw + "px: check col tap target");
}
assert(html.includes("<th>Prev</th>"), "Prev header compact");

/* ---- RPE explainer ---- */
assert(html.includes('data-act="rpeInfo"'), "tappable RPE header");
assert(html.includes("RPE ⓘ"), "RPE info label");
const rpe = app.rpeInfoHtml();
for (const t of ["Rate of Perceived Exertion", "how hard a set felt",
    "max effort, no reps left", "1 rep left", "2 reps left",
    "3 reps left", "optional", "effort", "progression"])
  assert(rpe.includes(t), "RPE modal: " + t);
const how = app.howItWorksHtml();
for (const t of ["RPE — how hard a set felt", "Rate of Perceived Exertion",
    "3 sets</b> by default"])
  assert(how.includes(t), "How Pyrah Works: " + t);
for (const t of ["## RPE", "Rate of Perceived Exertion",
    "3 sets by default", "| 10 | Max effort"])
  assert(readme.includes(t), "README: " + t);

console.log("ALL V2.3.1 TESTS PASS (3-set default builtins/add paths, " +
  "existing data unchanged, readable table geometry 320/360/430, " +
  "RPE explainer modal/How/README, version, offline)");
process.exit(0);
