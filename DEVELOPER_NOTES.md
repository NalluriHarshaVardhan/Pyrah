# Pyrah — Developer Notes

## Architecture

Pyrah (Pyra = fire + H, tagline "Train with purpose.", brand line
"FITNESS • STRENGTH • PROGRESS") is a single-activity Android app
wrapping a self-contained web app, by Pyrah / Lava. Since v2.0.0 the
identity is a clean break: package id `com.pyrah.app`, Java package
`com.pyrah.app`, and local-storage key `pyrah_v1`. v2.0.0 is a fresh
install beside any earlier build — on-device data from earlier builds
is not carried over automatically. Exported JSON backups from earlier
builds still import (Profile → Import JSON), which is the supported
migration path. Keep the package id, signing key and storage key
stable from v2.0.0 onward so future updates install in place.

```
app/src/main/
├── AndroidManifest.xml            package com.pyrah.app, v2.0.0 (code 14)
├── java/com/pyrah/app/
│   ├── MainActivity.java          WebView shell + JS bridge (see below)
│   ├── Notify.java                notification channels, inexact alarms
│   ├── ReminderReceiver.java      reminder/streak alert firing + dedupe
│   └── BootReceiver.java          alarm reschedule after reboot/update
├── assets/
│   ├── index.html                 ENTIRE app: UI, logic, exercise library
│   └── branding/                  in-app logo WebPs (mark + full logo)
assets/branding/                   original Pyrah logo PNGs (full logo,
                                   mark-only, 512px icon) — public-repo safe,
                                   unlike RepDB images which stay gitignored
└── res/                           launcher icons (all densities), dark theme
build.sh                           manual build, no Gradle
tests/logic.test.js                Node tests for pure logic + library checks
```

- **UI/logic:** one HTML file (vanilla JS, no frameworks, no CDN — works
  offline). Rendering is template-string based with a single delegated
  click/change/input event handler (`data-act` / `data-chg` / `data-inp`
  attributes).
- **Android shell (`MainActivity`):** enables JavaScript + DOM storage,
  keeps the screen on, routes the Android back button to the in-app
  navigation stack (see below), and exposes a small JS bridge
  (`window.AndroidBridge`):
  - `vibrate(ms)` — rest-timer / rep-counter feedback
  - `saveTextFile(name, content)` — JSON backup export via
    `ACTION_CREATE_DOCUMENT` (Storage Access Framework, no storage
    permission needed); result reported via `window.__exportDone(ok)`
  - `openTextFile()` — backup import via `ACTION_OPEN_DOCUMENT`; file text
    delivered via `window.__importData(text)`
  - In a plain browser (no bridge) export/import falls back to
    copy/paste text areas, so `index.html` is fully testable on desktop.
- **Permissions:** `VIBRATE`, `POST_NOTIFICATIONS` (requested in-app on
  Android 13+ after an explanation modal), `RECEIVE_BOOT_COMPLETED`
  (alarm reschedule), `FOREGROUND_SERVICE` +
  `FOREGROUND_SERVICE_SPECIAL_USE` (live workout notification). No
  `INTERNET` permission and no exact-alarm permission — the app,
  notifications included, is fully offline.
- **Privacy / backup (v1.6.2):** manifest sets
  `android:allowBackup="false"`, `usesCleartextTraffic="false"` and
  `debuggable="false"`, with no `dataExtractionRules`/
  `fullBackupContent`. Exported components are only `MainActivity`
  (launcher) and `BootReceiver` (protected system broadcasts);
  `WorkoutService` and `ReminderReceiver` are `exported="false"`.
  Data lives only in private app storage. Backup (v2.1.0) is a local
  file in a user-picked SAF folder (`BackupStore.java`,
  ACTION_OPEN_DOCUMENT_TREE + persistable URI permission, no broad
  storage permission): `pyrah-backup.json` + dated rotation (last 5),
  temp-write-then-verify, triggers on workout completion / debounced
  changes / app-open-if-stale-24h, status in Profile, fresh-install
  restore prompt with preview, monthly reminder. The file lives
  outside app storage so it survives uninstall/clear-data; manual
  JSON export/import remains. Pure decisions (rotation, triggers,
  reminders, preview, validation) live in `index.html` and are covered
  by `tests/v210.test.js`.

## Exercise illustrations (offline, original)

Every exercise detail screen shows a two-panel START/FINISH illustration;
the exercise list shows a finish-pose thumbnail; the workout screen has a
Form guide button opening the same illustration + cues in a sheet.

- **How it works:** illustrations are inline SVG generated in JS
  (`exerciseSvg(ex)` in `index.html`) — no image files, no downloads.
  A mannequin figure (thick rounded limbs/torso, far-side limbs lighter)
  is posed per movement pattern on a light card, target muscle highlighted
  red/orange, equipment drawn (barbell/dumbbells/cable tower/machine/
  bench/rack/bodyweight as applicable).
- **Pose templates:** `POSE_TEMPLATES` holds 111 named templates
  (benchFlat, squat, deadlift, pulldown, curl, plank, kbSwing, run, ...),
  each `[startPose, finishPose, prop]`. A pose is joint coordinates
  (head/shoulder/pelvis/elbow/wrist/knee/ankle, near + far side, optional
  front view). `POSE_OVERRIDES` maps seed exercise names to templates;
  `POSE_RULES` regexes cover name patterns; unknown/custom exercises fall
  back to a sensible template from muscle group (`MUSCLE_TEMPLATE`) with
  their equipment drawn. `highlightRegion(ex)` picks the highlighted
  muscle segment. All 166 seed exercises map to a specific template
  (0 generic fallbacks — enforced by `tests/logic.test.js`).
- **Licensing:** illustrations are original and generated by this code.
  Do NOT replace them with copied images (e.g. Hevy assets or
  free-exercise-db/wrkout images, whose image provenance/licensing is
  unclear) — that would be unsafe for a public release. To improve a
  pose, edit its joint coordinates in `POSE_TEMPLATES`; to add a pattern,
  add a template + override/rule and extend the coverage test.
- **Preview:** a contact sheet of all 166 illustrations can be generated
  from `exerciseSvg()` in Node for visual review before release.

## Back navigation (explicit stack, v1.3.0)

The SPA swaps screens without URL/history entries, so
`WebView.canGoBack()` is always false. v1.1.0 inferred a stack from
screen-change snapshots; phone testing (2026-12-28) showed that could
loop between pages without ever exiting, and list scroll position was
lost on back. v1.3.0 replaced it with an explicit stack state machine
(`navStack`, `go()`, `goTab()`, `popNav()`, `handleBack()`):

- Bottom tabs (Home / Workout / Exercises / Profile) are roots;
  `goTab()` resets the stack to that single root entry — tab hopping
  never accumulates history.
- `go(screen, params)` pushes one entry after saving the current
  entry's `window.scrollY`; `popNav()` pops one entry and restores its
  scroll (re-applied after 60 ms once layout/images settle). Exercise
  search/filter state lives in `exFilter` and survives navigation.
- `handleBack()` priority: close open modal/sheet (incl. rep counter)
  → pop one entry (the exercise picker is a normal entry, so back
  cancels it to its origin with scroll restored) → non-Home tab root
  goes to Home root → return `false` at Home so Android exits.
  Repeated back presses always terminate in exit within stack depth.
- Active workout always sits on `[Home, Workout]`: back goes Home with
  the workout preserved (resume banner), next back exits — no loop
  back into the workout.
- In-place re-renders (toggle set/favorite, add set) preserve scroll;
  only navigation changes it.
- **Android:** `MainActivity.onBackPressed()` evaluates
  `window.__handleBack()` and calls `super.onBackPressed()` (exit) only
  when the result is not `"true"`; null WebView exits directly.
  `android:enableOnBackInvokedCallback="false"` in the manifest keeps
  `onBackPressed` reliably invoked on Android 13+ despite targetSdk 34
  predictive back. Covered by `tests/nav.test.js`, including the exact
  phone-test sequences and 60 rounds of random navigation.

## UI structure (v1.3.0)

Hevy-style layout/UX patterns with Pyrah branding (no Hevy assets,
text, or social feed). Tab roots: `home`, `workoutTab` (Start Empty
Workout, My Routines, Built-in Routines), `exercises`, `profile`
(stats/history/measurements/calculators/settings/backup/credits are
pushed screens under Profile). Built-in routines are code templates
(`BUILTIN_ROUTINES`, ids `builtin:*`) — not saved data; copying one
adds a normal user routine, so the `pyrah_v1` schema is unchanged.
Every exercise row renders `thumbHtml()` (RepDB peak/main photo,
`loading="lazy"` + async decode, SVG fallback via `onerror`).

## Data schema (localStorage)

Single key `pyrah_v1`, versioned (`version: 1`). Weights are always
stored in **kilograms** internally; kg/lb is a display-only conversion.

```jsonc
{
  "version": 1,
  "settings": { "unit": "kg" | "lb", "rest": 90 },   // default rest seconds
  "customExercises": [ { "id": "custom:<uid>", "name": "...", "muscle": "Chest",
                         "equip": "Cable", "secondary": "Triceps", "custom": true } ],
  "favorites": ["seed:barbell-bench-press", ...],
  "routines": [ { "id": "...", "name": "Push",
                  "items": [ { "exId": "seed:...", "sets": 4, "reps": 8, "rest": 120 } ] } ],
  "workouts": [ { "id": "...", "name": "Push", "startedAt": 0, "endedAt": 0,
                  "durationSec": 3600, "notes": "",
                  "items": [ { "exId": "seed:...", "rest": 120, "superset": null | "ss<uid>",
                               "note": "",
                               "sets": [ { "type": "warmup|normal|drop|failure",
                                           "weightKg": 60, "reps": 10,
                                           "rpe": "8", "done": true } ] } ] } ],
  "measurements": [ { "id": "...", "date": 0, "weightKg": 70,
                      "waist": null, "chest": null, "arm": null, "thigh": null } ],
  "active": null   // or an in-progress workout in the same shape as workouts[]
}
```

Notes:
- Seed exercise IDs are stable slugs (`seed:<name-slug>`); never rename a
  seed exercise without a migration, or history/routines will orphan.
- Import validates `version === 1` and array fields before replacing state.
- Schema changes: bump `version`, add a migration in `loadState()`, keep
  import backwards-compatible where possible.

## Build from source (manual route, no Gradle)

Requirements: **JDK 17** (e.g. Eclipse Temurin) and **Android SDK**
command-line tools with `platforms;android-34` and `build-tools;34.0.0`.

```bash
# 1. JDK 17 — https://adoptium.net (Temurin 17 LTS), unpack anywhere
# 2. Android command-line tools — https://developer.android.com/studio#command-tools
#    unpack to $ANDROID_SDK/cmdline-tools/latest, then:
export JAVA_HOME=/path/to/jdk-17
export ANDROID_SDK=/path/to/android-sdk
yes | $ANDROID_SDK/cmdline-tools/latest/bin/sdkmanager --licenses
$ANDROID_SDK/cmdline-tools/latest/bin/sdkmanager "platforms;android-34" "build-tools;34.0.0"

# 3. Build (defaults expect ~/workspace/tools/jdk and ~/workspace/tools/android-sdk;
#    override with JAVA_HOME / ANDROID_SDK env vars)
./build.sh
# -> build/Pyrah.apk, signature-verified, badging printed
```

`build.sh` steps: `aapt2 compile` (resources) → `aapt2 link` (manifest +
assets) → `javac` (MainActivity against android.jar) → `d8` (dex,
min-api 24) → zip `classes.dex` into APK → `zipalign` → `apksigner sign`
→ `apksigner verify` + `aapt2 dump badging`.

**Signing:** the script debug-signs with a keystore at
`~/.android/pyrah-debug.keystore` (auto-generated on first build with
standard debug credentials). The keystore lives **outside the repo** and must never
be committed (see `.gitignore`). For a future Play Store / public release,
generate a proper release keystore, keep it backed up offline, and note
that users must export/import data when switching signing keys.

**Version bumps:** update `android:versionCode` / `android:versionName` in
`AndroidManifest.xml`, the version string in the Profile screen footer in
`index.html`, and add a `CHANGELOG.md` entry.

## Motivation & notifications (v1.6.0, training streak v1.6.1)

- **Training-streak logic** (`computeMotivation` in `index.html`,
  pure/unit-tested; v1.6.1 replaced the v1.6.0 daily streak after
  the critique that nobody trains 30 days continuously): the streak
  counts **workout days in one chain**. A link between two workout days
  holds when the rest days between them are within
  `settings.restAllowance` (1–2, **default 1, max 2** by design;
  `normRestAllowance` clamps above 2 down to 2, missing/invalid to 1).
  Default: train Mon, rest Tue, train Wed = chain continues; Wed missed
  too (2 consecutive non-workout days) breaks it at midnight. At
  allowance 2 the same pattern shifts one day later. The at-risk alert
  fires on the due day (deadline = last workout + allowance + 1), not
  on the rest day itself. States:
  `trained`, `rest` (rest day 1..allowance-1), `lastRest` (final allowed
  rest day), `trainToday` (deadline day = last workout + allowance + 1;
  the only at-risk state), `broken`. Longest = best chain ever.
  Milestone ids (`streak7/30/100`) are unchanged so earned badges carry
  over; names/descriptions now say workout streak. Weekly goal is the
  Mon–Sun calendar week (default 4, `settings.weeklyGoal`); active weeks
  are consecutive weeks with ≥1 workout (pending current week does not
  break it). Backdated/deleted workouts and allowance changes recompute
  automatically because streaks are derived, never stored. Milestone
  earned-state is derived too; `S.achievements` only records which badges
  were already celebrated so notifications fire once.
- **Notification flow:** JS `syncNotifications()` (called from
  `saveState()`) sends settings + streak snapshot to
  `AndroidBridge.scheduleNotifications(json)`; `Notify` stores it in
  SharedPreferences and sets inexact `setAndAllowWhileIdle` alarms.
  Snapshot carries `streakWorkouts`, `restAllowance` and
  `streakDeadlineDay`. `ReminderReceiver` re-checks at fire time:
  trained today → silent; streak alert only when today equals the
  deadline day (never on a safe rest day); daily reminder skipped on
  safe rest days and on the deadline day when the streak alert covers
  it (comeback nudge only),
  dedupes once per day per type, then reschedules. `BootReceiver`
  reschedules on boot/update/timezone change. Bridge also exposes
  `getNotificationState`, `requestNotificationPermission` (result via
  `window.__notifPermission`), `testNotification`, `notifyMilestone`;
  notification taps pass `open_screen` to `window.__openScreen`.
- **Defaults:** notifications on (nothing shows until permission is
  granted on Android 13+), reminder 18:00, streak alert 19:00, weekly
  goal 4, rest allowance 1, live workout notification on. Old state/backups get defaults
  via `ensureMotivationSettings()` in `migrateState()`.
- **Live workout notification:** `computeLiveWorkout()` (pure) derives
  current exercise/set, done/total sets, next exercise and elapsed from
  the active workout; `syncLiveWorkout()` (from `saveState()`, throttled
  800 ms, forced on load for restart restore) sends it to
  `AndroidBridge.updateLiveWorkout(json)`. `Notify` persists the
  snapshot and starts `WorkoutService`, a `specialUse` foreground
  service (`START_STICKY`) whose ongoing notification uses a chronometer
  for elapsed time and a sets progress bar — no periodic wakeups.
  Because the snapshot is native, the notification survives UI process
  death and is restored by `BootReceiver` after reboot while
  `liveActive` is set. Finish/Discard/Reset call `stopLiveWorkout()`
  (service stopped + notification cancelled immediately); Finish then
  posts a separate dismissible completion notification. Tap opens
  `MainActivity` with `open_screen=workout`. If `POST_NOTIFICATIONS` is
  denied, the service still runs but Android hides its notification;
  the workout itself is unaffected. Note for a future Play Store
  release: `specialUse` FGS requires a declaration/review justification
  in Play Console.

## Tests

```bash
node tests/logic.test.js   # pure logic: 1RM, volume, unit conversion,
                           # overload rule, plate/warm-up calculators,
                           # exercise-library size/uniqueness,
                           # illustration coverage (166/166 mapped, valid SVG)
node tests/nav.test.js     # navigation stack regressions: scroll restore,
                           # routine photos, tab roots, back termination
node tests/photos.test.js  # RepDB mapping coverage, bundled files,
                           # attribution, no INTERNET permission
node tests/compat.test.js  # fresh defaults + old backup JSON import
node tests/v15.test.js     # Pyrah branding + identity
node tests/v151.test.js    # v1.5.1 refined plate+flame logo, version bump
node tests/v152.test.js    # v1.5.2 locked branding: tagline + brand line
node tests/v153.test.js    # v1.5.3 barbell-P logo everywhere
node tests/v14.test.js     # routine delete, empty My Routines, theme
node tests/v141.test.js    # compact rest timer layout
node tests/v16.test.js     # v1.6.0 weekly goal/milestones,
                           # notification decisions, native wiring
node tests/v161.test.js    # v1.6.1 training streak: rest allowance
                           # (max 2), deadline-day alert only
node tests/v162.test.js    # v1.6.2 privacy: allowBackup=false,
                           # manifest audit, privacy wording
node tests/v200.test.js    # v2.0.0 clean break: com.pyrah.app,
                           # pyrah_v1, fresh defaults, name scrub,
                           # old backup import
```

The app script guards browser-only init, so the same file loads under Node
with minimal DOM stubs. A jsdom smoke test (home → exercises → search →
detail → workout → rep counter → finish → persistence → stats) was used
during development; re-adding it as a dev-dependency test is on the roadmap.

## Adding exercises

Seed library lives in the `LIB` object at the top of `index.html`, grouped
by muscle. Format per entry: `Name|Equipment|Secondary muscles`, entries
separated by `;`. Equipment must be one of the `EQUIPMENT` list values.
Form cues are generated from the exercise name pattern (`formCues()`), and
the START/FINISH illustration is generated from the pose-template mapping
(see "Exercise illustrations" above) — add a `POSE_OVERRIDES` entry for a
new seed exercise so it gets a specific pose instead of a pattern match.
Users can also add unlimited custom exercises in-app without touching
code; they get an illustration from muscle group + equipment.

## Known limitations

- **Rep counter is manual tap counting**, not camera-based auto-counting.
- **Exercise photos** cover 142/166 seed exercises (RepDB free tier);
  the rest and custom exercises use stylised generated illustrations,
  not photos/videos.
- **Data is local-only**: stored only in the app's private on-device
  storage; no cloud sync or multi-device support. Since v1.6.2 the
  manifest sets `android:allowBackup="false"` (no
  `dataExtractionRules`/`fullBackupContent`), so Android Auto Backup,
  cloud backup and device-to-device transfer cannot copy app data off
  the phone — this matches the "data stays on your phone" promise.
  Automatic local backup (v2.1.0) plus manual JSON export/import
  backup and the only way to move data. Uninstalling, clearing app data
  or losing the phone without a backup file loses data.
- Release APK is **debug-signed** (sideload only, not Play Store).
- No wearable/watch integration. Notifications are offline/local
  (see Motivation & notifications); inexact alarms may be delayed by
  Doze/battery saving.
- Cardio entries log sets/reps/weight like strength work; duration/distance
  go in notes (dedicated cardio fields are roadmap).

## Roadmap

- Real device screenshots for README; jsdom smoke test committed as dev test
- Dedicated cardio logging (duration/distance)
- Rest-timer notification when app is backgrounded
- CSV export; Hevy/Strong CSV import
- Optional cloud backup (user-owned storage), release signing + Play Store
- Workout templates library, RPE-based auto-regulation

## Exercise photos (RepDB free tier, v1.2.0)

142/166 seed exercises map to RepDB free-tier flat illustrations
(start/peak, or main for holds); the other 24 have no correct RepDB
equivalent and keep the SVG illustration, as do custom exercises.
Mapping: `repdb-mapping.json` (seed id -> RepDB id + poses), mirrored as
`REPDB_MAP` in `index.html`. Bundled files live in
`app/src/main/assets/exercise-images/<repdb-id>-<pose>.webp`
(384px, WebP q80, 257 files, ~2.5 MB) and are rendered by
`exerciseMedia()`; a missing file swaps in the SVG via `photoFallback()`,
so a build without images still works.

### License compliance checklist (RepDB Free Tier License v1.0)

Verified against `LICENSE-DATA.md` + `ATTRIBUTION.md` in the official
`github.com/repdb/exercise-dataset` repo before bundling:

- [x] Free personal + commercial use **inside applications** — photos are
      bundled in the APK only.
- [x] Visible attribution "Exercise data by RepDB (repdb.co)":
      Profile -> Credits, under each photo, and README Credits section.
- [x] No redistribution as a dataset/dataset repo/API: images are
      gitignored (`app/src/main/assets/exercise-images/`), never committed
      to the public repo; only the id mapping + fetch script are.
      Full `exercises.json` is not copied into the repo.
- [x] Only free flat images (`images/flat/*`); `premium-samples/` and
      paid styles are never used or shipped (asserted in fetch script
      and `tests/photos.test.js`).
- [x] Resize/crop for in-app use only (384px WebP); no generative-AI
      derivation.
- [x] No API key, no account, no INTERNET permission added.

### Rebuilding with photos

```bash
python3 scripts/fetch-repdb-images.py            # download + resize
# or: python3 scripts/fetch-repdb-images.py --source /path/to/repdb-clone
./build.sh
```

The fetch script runs no code from the dataset repo; it reads
`exercises.json` and copies/resizes only mapped flat images. Without it,
`./build.sh` still succeeds and the app uses SVG illustrations.

## v1.4.0 notes (2026-12-28 screenshot feedback)

- **Rest timer layout:** `#restbar` is fixed at
  `bottom: calc(var(--tabbar-h) + env(safe-area-inset-bottom) + 10px)`;
  `nav` height derives from the same `--tabbar-h` (64px), so the bar can
  never cover the tab bar. `tickRest()`/`stopRest()` toggle
  `body.rest-active`, which adds bottom padding so the bar never covers
  set rows, Add Set or Add Exercise. Z-index: nav 30 < restbar 40 <
  modal 50 < toast 80 (toast also lifts while the timer is active).
- **My Routines empty by default:** `defaultState().routines` is `[]`.
  `migrateState()` runs once on load/import (flag
  `migrations.v14EmptyRoutines`): it removes routines exactly matching
  the v1.0–v1.3 seeded Push/Pull/Legs signatures (name +
  `exId:setsxrepsRrest` sequence from `starterRoutines()`), at most one
  per name, and only when the routine has no `source` flag. New,
  duplicated and copied routines are tagged `source: "user"` /
  `"builtin:<id>"` so they are never migrated away. Known ambiguity: a
  pre-v1.4 copy of built-in Push/Pull/Legs is indistinguishable from the
  seeded original; the one-per-name cap keeps any second copy.
- **Delete routine:** ⋯ menu on My Routines cards (`routineMenu`) and
  Delete on routine detail, both via `delRoutine` with a confirm dialog
  naming the routine; built-in ids are refused. Deleting from
  detail/edit pops the nav stack; deleting from a card re-renders.
- **Theme:** red/black/white via CSS vars (`--bg:#000`, `--txt:#fff`,
  `--acc:#e50914`, `--acc2:#ff4d4d`). `tests/v14.test.js` asserts no
  blue/green accent hexes remain (illustration skin/equipment greys and
  pool water are content, not UI accents).
- **Tests:** `tests/v14.test.js` covers timer CSS offsets + padding
  class toggling, delete flows, empty state, migration
  preserve/remove cases, duplicate photo button removal, and theme.

## v1.4.1 notes (2026-12-28 timer screenshot feedback)

- **Rest timer internals:** v1.4.0 positioned the bar correctly but its
  inside layout still broke: `flex-wrap:wrap` + shrinkable `.grow` time
  block + generic `.btn.sm` controls produced a tall stacked bar with the
  "-15s" button overlapping the time. Now `#restbar` is a fixed-height
  (68px) nowrap row: `.rest-clock` (`flex:none`, min-width 72px, tabular
  21px time, 9px REST label) + scoped `.rest-btn` pills (44px tall,
  9x4 padding, 14px font, `flex:1 1 auto;min-width:0`). Estimated min
  content width 314px incl. margins, so 320px viewports fit without
  wrapping or clipping. `body.rest-active` padding reduced to match the
  shorter bar (+96px). `-webkit-text-size-adjust:100%` on `html` prevents
  WebView text autosizing from inflating fixed bars; modal/rep-counter
  `.sheet .btn` is scoped compact (15px, 12x10, min-height 48px). Toast
  has no buttons and needed no change.
- **Tests:** `tests/v141.test.js` asserts bar/clock/button CSS, markup
  classes (no generic `.btn`, no `.grow`), 320px fit computation, and
  padding-class toggling. `tests/v14.test.js` wrap assertion updated to
  nowrap.
