/* Pyrah v2.4.1: new logo — full lockup in-app, P mark launcher. */
const fs = require("fs");
const assert = require("assert");
const html = fs.readFileSync("app/src/main/assets/index.html", "utf8");
const manifest = fs.readFileSync("app/src/main/AndroidManifest.xml", "utf8");
const readme = fs.readFileSync("README.md", "utf8");
const changelog = fs.readFileSync("CHANGELOG.md", "utf8");

assert(manifest.includes('android:versionCode="22"'), "versionCode 22");
assert(manifest.includes('android:versionName="2.4.1"'), "versionName 2.4.1");
assert(manifest.includes('package="com.pyrah.app"'), "package unchanged");
assert(!manifest.includes("android.permission.INTERNET"), "offline, no INTERNET");
assert(html.includes("Pyrah v2.4.1"), "footer v2.4.1");
assert(html.includes('src="branding/pyrah-mark.webp"'), "header P mark");
assert(html.includes('src="branding/pyrah-logo.webp"'), "in-app full logo");
assert(html.includes("Train with purpose."), "tagline kept");
assert(readme.includes("TRACK • IMPROVE • ACHIEVE"), "README logo line");
assert(readme.includes("assets/branding/pyrah-logo.png"), "README header logo");
assert(!readme.includes("loaded like a barbell"), "old logo description gone");
assert(changelog.includes("## v2.4.1"), "changelog entry");

function pngSize(p) {
  const b = fs.readFileSync(p);
  assert.strictEqual(b.toString("ascii", 1, 4), "PNG", p + " is PNG");
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}
assert.deepStrictEqual(pngSize("assets/branding/pyrah-logo.png"), [1174, 778], "full logo dims");
assert.deepStrictEqual(pngSize("assets/branding/pyrah-mark.png"), [810, 576], "mark dims");
assert.deepStrictEqual(pngSize("assets/branding/pyrah-icon-512.png"), [512, 512], "icon 512");
for (const [d, s] of [["mdpi",48],["hdpi",72],["xhdpi",96],["xxhdpi",144],["xxxhdpi",192]]) {
  assert.deepStrictEqual(pngSize(`app/src/main/res/mipmap-${d}/ic_launcher.png`), [s, s], d + " icon");
}
for (const p of ["app/src/main/assets/branding/pyrah-logo.webp",
                 "app/src/main/assets/branding/pyrah-mark.webp"]) {
  const b = fs.readFileSync(p);
  assert.strictEqual(b.toString("ascii", 0, 4), "RIFF", p + " webp");
  assert(b.length > 3000, p + " non-trivial");
}
console.log("ALL V2.4.1 TESTS PASS (new full logo in-app, P mark launcher all densities, version, offline, docs)");
process.exit(0);
