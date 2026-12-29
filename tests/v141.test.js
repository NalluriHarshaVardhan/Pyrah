/* Pyrah v1.4.1 regression tests: rest timer bar internal layout.
   the v1.4.0 screenshot: giant tall bar, stopwatch stacked above a
   "1:55" time overlapped by the "-15s" button, huge buttons.
   Root cause: #restbar used flex-wrap:wrap, the time lived in a shrinkable
   .grow block (wrapped icon/time/"rest" into a column), and controls used
   generic .btn.sm styles. Fix: nowrap single row, fixed-height bar, scoped
   .rest-clock/.rest-btn styles, tabular time that cannot shrink.
   Run: node tests/v141.test.js */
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
global.document = {
  addEventListener() {},
  getElementById: id => els[id] || null,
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
const tmp = path.join(__dirname, ".app-extracted-v141.js");
fs.writeFileSync(tmp, js);
const m = require(tmp);
fs.unlinkSync(tmp);

const css = html.match(/<style>([\s\S]*)<\/style>/)[1];
function rule(sel) {
  const r = css.match(new RegExp(sel.replace(/[.#]/g, "\\$&") + "\\{([^}]*)\\}"));
  assert(r, "CSS rule exists: " + sel);
  return r[1];
}

/* --- Bar: fixed height, single nowrap row, above tab bar --- */
const bar = rule("#restbar");
if (typeof click === "function") click("skipOnboardName"); /* v2.3 name prompt */
assert(/height:68px/.test(bar), "timer bar fixed height 68px");
assert(/flex-wrap:nowrap/.test(bar), "timer bar never wraps");
assert(!/flex-wrap:wrap/.test(bar), "old wrap layout gone");
assert(/align-items:center/.test(bar) && /gap:5px/.test(bar), "centered row, 5px gaps");
assert(/padding:10px 8px/.test(bar), "compact bar padding");
assert(/left:12px;right:12px/.test(bar), "full width with 12px margins");
assert(/bottom:calc\(var\(--tabbar-h\) \+ env\(safe-area-inset-bottom\) \+ 10px\)/.test(bar),
  "sits above tab bar / safe area");
assert(/border:1px solid var\(--acc\)/.test(bar), "red accent border on black");

/* --- Clock: cannot shrink, tabular time, tiny label fits the height --- */
const clock = rule(".rest-clock");
assert(/flex:none/.test(clock), "clock block never shrinks (no overlap)");
assert(/min-width:72px/.test(clock), "clock reserves 72px");
const time = rule(".rest-time");
assert(/font-size:21px/.test(time) && /font-weight:800/.test(time), "time 21px bold");
assert(/tabular-nums/.test(time), "tabular numbers, no width jitter");
assert(/white-space:nowrap/.test(time), "time never wraps");
assert(/font-size:9px/.test(rule(".rest-label")), "REST label tiny, fits 68px height");

/* --- Buttons: scoped compact pills, not generic .btn --- */
const btn = rule(".rest-btn");
assert(/height:44px/.test(btn), "timer buttons 44px tall (tap target, not giant)");
assert(/padding:9px 4px/.test(btn), "timer button padding 9x4");
assert(/font-size:14px/.test(btn), "timer button font 14px");
assert(/flex:1 1 auto/.test(btn) && /min-width:0/.test(btn),
  "buttons share leftover width and can shrink");
assert(/white-space:nowrap/.test(btn), "button labels never wrap");
assert(!/min-height:50px/.test(btn), "generic .btn min-height does not apply");
assert(/background:var\(--acc\)/.test(rule(".rest-btn.acc")), "Skip is red");

/* --- No text autosizing inflation in WebView --- */
assert(html.includes("-webkit-text-size-adjust:100%"),
  "text-size-adjust locked (prevents WebView font inflation)");
assert(/\.sheet \.btn\{font-size:15px;padding:12px 10px;min-height:48px/.test(css),
  "modal/rep-counter sheet buttons scoped compact too");

/* --- Min content width fits a 320px phone ---
   Fixed: margins 24 + border 2 + bar padding 16 + clock 72 + gaps 4x5=20.
   Buttons: label estimate 8.4px/char at 14px bold + 8px horizontal padding,
   worst case with "Resume" showing. */
const fixed = 24 + 2 + 16 + 72 + 20;
const labels = ["−15s", "+15s", "Resume", "Skip"];
const btnMin = labels.reduce((a, t) => a + Math.ceil(t.length * 8.4) + 8, 0);
assert(fixed + btnMin <= 320,
  "timer min content width " + (fixed + btnMin) + "px <= 320px viewport");

/* --- Markup: scoped classes, no generic .btn, no shrinkable .grow --- */
m.startRest(115);
const barHtml = els.restbar.innerHTML;
assert.strictEqual(els.restbar.style.display, "flex", "timer bar shows");
assert(barHtml.includes('class="rest-clock"'), "clock block present");
assert(barHtml.includes('class="rest-time">1:55<'), "time rendered 1:55");
assert((barHtml.match(/class="rest-btn/g) || []).length === 4, "four timer buttons");
assert(!barHtml.includes('class="btn'), "no generic .btn in timer bar");
assert(!barHtml.includes("grow"), "no shrinkable .grow time block");
["restMinus", "restPlus", "restPause", "restSkip"].forEach(act =>
  assert(barHtml.includes('data-act="' + act + '"'), "control present: " + act));
assert(bodyClasses.has("rest-active"), "content padding reserved while timer runs");
m.stopRest();
assert.strictEqual(els.restbar.style.display, "none", "timer hides on stop");
assert(!bodyClasses.has("rest-active"), "padding released on stop");

assert(html.includes("Pyrah v2.4.1"), "version string updated");

console.log("ALL V1.4.1 TESTS PASS (compact nowrap rest timer, scoped buttons, " +
  "fits 320px, no overlap)");
process.exit(0);
