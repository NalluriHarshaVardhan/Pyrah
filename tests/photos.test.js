/* Pyrah RepDB photo tests. Run: node tests/photos.test.js
   Verifies mapping coverage, bundled image files, attribution, and the
   SVG fallback for unmapped/custom exercises. Image-file checks are
   skipped (with a note) when images have not been fetched, so a fresh
   source checkout still passes. */
"use strict";
const fs = require("fs");
const path = require("path");
const assert = require("assert");

global.document = { addEventListener() {}, getElementById() { return null; } };
global.window = global;
const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "app/src/main/assets/index.html"), "utf8");
const js = html.match(/<script>([\s\S]*)<\/script>/)[1];
const tmp = path.join(__dirname, ".app-extracted-photos.js");
fs.writeFileSync(tmp, js);
const m = require(tmp);
fs.unlinkSync(tmp);

// Attribution present in app (credits + photo caption) and README
assert(html.includes("Exercise data by RepDB (repdb.co)"), "app attribution missing");
assert(html.includes("Credits"), "credits section missing");
const readme = fs.readFileSync(path.join(root, "README.md"), "utf8");
assert(readme.includes("Exercise data by RepDB (repdb.co)"), "README attribution missing");

// No premium content, no internet permission
assert(!/premium/i.test(html), "premium content must never ship");
const manifest = fs.readFileSync(path.join(root, "app/src/main/AndroidManifest.xml"), "utf8");
assert(!manifest.includes("android.permission.INTERNET"), "INTERNET permission must stay removed");

// Mapping coverage matches repdb-mapping.json
const mapping = JSON.parse(fs.readFileSync(path.join(root, "repdb-mapping.json"), "utf8"));
assert.strictEqual(Object.keys(m.REPDB_MAP).length, mapping.matched);
assert.strictEqual(mapping.matched + mapping.unmatched.length, m.SEED.length);
const seedIds = new Set(m.SEED.map(e => e.id));
Object.keys(m.REPDB_MAP).forEach(id => assert(seedIds.has(id), "mapped id not a seed: " + id));

// Every mapped exercise renders local photo paths; unmapped/custom render SVG
let photoCount = 0;
m.SEED.forEach(ex => {
  const media = m.exerciseMedia(ex);
  const thumb = m.exerciseMedia(ex, true);
  if (m.photoFor(ex)) {
    photoCount++;
    assert(media.includes("exercise-images/") && media.includes(".webp"), ex.name);
    assert(media.includes("START") || media.includes("POSITION"), ex.name);
    assert(thumb.includes("<img") && thumb.includes("exercise-images/"), ex.name + " thumb");
    assert(media.includes("onerror=\"photoFallback(this)\""), ex.name + " fallback handler");
  } else {
    assert(media.includes("<svg") && media.includes("START"), ex.name + " SVG fallback");
    assert(thumb.includes("<svg"), ex.name + " SVG thumb fallback");
  }
});
assert.strictEqual(photoCount, mapping.matched);
const custom = { id: "custom:x", name: "My Move", muscle: "Chest", equip: "Dumbbell", custom: true };
assert(m.exerciseMedia(custom).includes("<svg"), "custom exercise uses SVG fallback");

// Bundled files: every mapped image exists (when fetched), no extras/premium
const imgDir = path.join(root, "app/src/main/assets/exercise-images");
if (fs.existsSync(imgDir)) {
  const files = new Set(fs.readdirSync(imgDir));
  const expected = new Set();
  Object.values(mapping.map).forEach(v =>
    v.poses.forEach(pose => expected.add(v.repdb + "-" + pose + ".webp")));
  expected.forEach(f => assert(files.has(f), "missing bundled image " + f));
  files.forEach(f => {
    assert(expected.has(f), "unexpected image file " + f);
    assert(!/premium/i.test(f), "premium file bundled: " + f);
  });
  console.log("Bundled images verified: " + files.size + " files");
} else {
  console.log("NOTE: exercise-images/ not fetched; skipping file checks (SVG fallback build).");
}
console.log("ALL PHOTO TESTS PASS (" + mapping.matched + "/" + m.SEED.length +
  " exercises with RepDB photos, " + mapping.unmatched.length + " SVG fallback)");

process.exit(0);
