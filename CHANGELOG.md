# Changelog

## v2.4.1 — 2026-12-29

### Changed
- **New logo.** Full lockup (white P mark with red bars/swoosh, PYRAH
  wordmark, TRACK • IMPROVE • ACHIEVE) inside the app — About brand
  block and first-open name screen, on a black tile in Light mode.
  The P mark alone is the launcher app icon at all densities.
  Header uses the P mark. Name and "Train with purpose." tagline
  unchanged; duplicate brand line removed where the logo carries it.

## v2.4.0 — 2026-12-29

### Changed
- **Refined Ember dark theme.** Dark is now near-black `#0a0a0b` with
  warm grey `#17171a` cards, off-white text and a softer crimson
  `#e5484d` accent (red only as accent), replacing pure black with
  bright red. Calendar/heatmap intensity, XP bar, set-done rows, PR
  and streak gradients retuned to match.

### Added
- **Light mode.** Profile → You & Settings → Appearance offers
  **Dark / Light / System** (default Dark). Light is off-white
  `#fafafa`, white cards, black text, red `#d92323` accent. System
  follows the phone's dark/light setting live. All screens, modals,
  rest timer, calendar and tab bar are themed; status/navigation bars
  follow too. Theme choice persists and is included in backup.

## v2.3.3 — 2026-12-29

### Changed
- **Thin Line icons everywhere.** Generic emoji icons replaced with an
  approved inline-SVG set (style A): 24px grid, white 1.8px stroke,
  rounded caps/joins, single red accent detail, dark tiles in Profile
  and How Pyrah Works. Covers Profile sections, bottom tabs, Home
  cards, milestones, XP breakdown, PR/level-up celebrations, favorite
  star, search, rest timer and rep counter. Emoji remain only in
  celebratory text and notification copy.
- **Header overlap fixed.** The sticky header is now solid black with
  a divider (content no longer shows through under the logo/tagline
  while scrolling), content has clear padding below the header, and
  extra bottom padding keeps section headings clear of the tab bar.

## v2.3.2 — 2026-12-29

### Changed
- **Reset Data is now easy to find.** Clear **Reset Data** entry on the
  main Profile screen (Backup & Recovery section), plus entries in
  Backup & Recovery and You & Settings → Danger zone. It opens a
  dedicated page explaining exactly what is erased (workouts, routines,
  streak, level/XP, PRs, measurements, name/settings), suggests
  exporting a backup first, and requires typing `RESET` to confirm.
  Reset starts Pyrah fresh including the name prompt. The backup file
  in the chosen folder is **not** deleted and can be restored later;
  automatic backup turns off after reset so the empty app cannot
  overwrite it.

## v2.3.1 — 2026-12-29

### Changed
- **3 sets by default.** Built-in routines, exercises added to a new
  routine, and exercises added mid-workout all start with 3 sets
  (previously some built-ins had 4 or 2). Existing user routines and
  workouts are unchanged.
- **Readable set table.** Wider KG/REPS/RPE input columns with more
  spacing and larger, bolder numbers — values like 102.5 stay fully
  visible at phone widths, with no clipping against Prev/check/options.

### Added
- **RPE explained in-app.** Tap **RPE ⓘ** in the workout table:
  Rate of Perceived Exertion, 10 = max effort/no reps left, 9 = 1 rep
  left, 8 = 2 left, 7 = 3 left; optional, for tracking effort and
  progression. Also in How Pyrah Works and the README.

## v2.3.0 — 2026-12-29

### Added
- **Your name, instead of a login.** On first open Pyrah asks
  "What should Pyrah call you?" — enter a name once (or skip; nobody
  is blocked) and Pyrah uses it in the Home greeting, smart messages,
  PR/level-up celebrations, and Profile. Existing users get the same
  one-time, skippable prompt on next open; data is untouched. The name
  is editable anytime in Profile, stored only on the phone, and
  included in backup export/import. No account, no login, no sync,
  no internet — Pyrah stays fully offline.
- **Reorganized Profile + How Pyrah Works.** Profile is now short and
  grouped (You, Training, Measurements, Notifications, Backup &
  Recovery, Learn), each opening its own screen; Notifications and
  Backup entries show live summary status (on/off + times, last
  backup). New **How Pyrah Works** page explains streaks, levels/XP,
  PRs, calendar, notifications, backup, measurements and calculators
  in plain words. README rewritten complete with every system.

## v2.2.0 — 2026-12-29

### Added
- **Levels & XP — earned by training, never by opening the app.**
  XP is derived from completed workout history (backdated/deleted
  workouts recompute): 50 XP per completed session, 2 XP per completed
  working set (warm-ups excluded, max 30 sets counted per session),
  40 XP per Mon–Sun week hitting the weekly goal, streak-chain
  milestones (7/30/100 workouts: +50/+150/+400 XP), and 25 XP per
  personal record. Levels need increasing XP (L1 Spark 0, L2 Ember
  150, L3 Flame 400, L4 Blaze 800, L5 Inferno 1400, L6 Wildfire
  2200, L7 Solar Flare 3300, L8 Phoenix 4800, L9 Titan Flame 6800,
  L10 Eternal Flame 9500, then growing gaps). Home and Profile show
  level, XP progress bar to the next level, and a full XP breakdown;
  crossing a level celebrates on the finish screen with XP gained.
- **Personal record celebration & PR history.** Per exercise, Pyrah
  tracks heaviest weight, most reps at top weight, best estimated
  1RM, and best session volume (completed working sets only). The
  first-ever session is a baseline, never a PR. Beating a previous
  best shows an animated PR celebration (reduced-motion respected)
  with previous vs new performance and percentage improvement;
  multiple PRs in one workout are all listed. Achievements are saved
  in PR history (Profile, Statistics, and each exercise page),
  included in backup export/import, deduped so reopening/editing
  never re-celebrates, and derived for existing v2.1 history on
  migration.
- **Smart motivational messages.** Contextual and guilt-free, no
  generic filler: first workout "Your journey has started.", PR
  "Stronger than your previous best.", missed session "One missed
  session doesn't erase progress.", weekly goal "You kept your
  commitment.", return after a break "Welcome back. Start where you
  are." — plus rest-day, due-day, new-week, streak-milestone and
  level-up variants across Home, the finish screen, and notifications
  (same notification system, no extra spam).
- **Training Calendar (GitHub-style).** Profile → Training Calendar
  (also from Home): 26-week contribution heatmap plus a month view
  with navigation, legend, and today marker. Workout days are red
  with intensity by session duration; rest days inside the streak
  allowance are planned recovery; a missed day is the due day that
  passed without a workout; later break days and days before the
  first workout are never labelled missed. Tap any day for workout
  type, duration, sets and volume, with a monthly consistency
  summary. Backdated workouts appear correctly.

Package, signing key, permissions, offline behaviour, automatic
local backup, live workout notification, training streak (default 1
rest day, max 2) and RepDB attribution are unchanged; data is
preserved on update.

## v2.1.0 — 2026-12-28

### Added
- **Automatic local backup & recovery.** Profile → Backup & Recovery:
  pick a folder once via Android's Storage Access Framework (persistable
  permission, no broad storage permission; `Downloads/Pyrah` suggested).
  Pyrah writes `pyrah-backup.json` plus dated copies
  (`pyrah-backup-YYYY-MM-DD.json`, last 5 kept) after every completed
  workout, after routine/settings/measurement changes (debounced), and
  on app open when the last backup is over 24 hours old. Writes are
  temp-file-first and verified (JSON parses, non-empty) before replacing
  the latest backup; Profile shows last-backup time/status with retry.
  Because the file lives outside app storage, it **survives uninstall
  and clear-data**; a fresh install shows a restore prompt with a
  preview (workouts/routines/measurements/date) before importing.
  Folder moved/deleted or permission revoked shows a clear problem
  state and re-pick prompt — never a crash, never blocks workouts.
  Gentle reminders if backup is not set up after the first workout or
  the last backup is over 30 days old (in-app + monthly notification,
  respecting notification settings). Manual Export/Import JSON remains;
  import validates the file and leaves current data untouched on
  failure. Clear in-app copy explains: data lives only on this phone,
  automatic backup protects against uninstall/clear-data/phone change,
  and without a backup file data cannot be recovered.
  `allowBackup="false"`, permissions, package, signing key and offline
  behaviour are unchanged — no internet, no account, nothing leaves
  the phone.

## v2.0.0 — 2026-12-28

### Changed
- **Clean-break identity.** Package id is now `com.pyrah.app`, the Java
  package is `com.pyrah.app`, and the local-storage key is `pyrah_v1`.
  All internal references to the previous name and any personal name
  were scrubbed from source, manifest, native code, docs and tests;
  author/developer fields read Pyrah / Lava only. Signing key,
  `allowBackup="false"`, permissions, logo/branding, streaks,
  notifications and the live workout notification are unchanged, as is
  RepDB attribution with exercise images kept out of the repo.
- **Fresh install:** v2.0.0 installs beside earlier builds as a new
  app; on-device data from earlier builds is **not** carried over.
  To keep history: export JSON from the old app first, install
  v2.0.0, import the backup (old-format backups are accepted), then
  uninstall the old app. Fresh defaults: My Routines empty, weekly
  goal 4, rest allowance 1 day (max 2).

## v1.6.2 — 2026-12-28

### Fixed
- **Android backup disabled to match the privacy promise.** The manifest
  previously had `android:allowBackup="true"` with no backup exclusion
  rules, so Android Auto Backup / device-to-device transfer could have
  copied app data off the phone. It is now
  `android:allowBackup="false"`: workout data lives only in the app's
  private on-device storage, and the only backup is the user's manual
  JSON export (Profile → Export JSON). Also explicitly set
  `usesCleartextTraffic="false"` and `debuggable="false"`. Permissions,
  package id (`com.pyrah.app`), signing key and data key
  (`pyrah_v1`) are intentionally unchanged — the internal legacy
  names are kept so the update installs over previous versions with all
  data preserved.

## v1.6.1 — 2026-12-28

### Changed
- **Training streak replaces the daily streak.** Nobody workouts 30 days
  continuously — rest days are part of training. The streak now counts
  **workout days in one unbroken training chain**: each completed
  workout day adds 1, and rest days between workouts do not break it —
  allowance editable 1–2 in Profile, **default 1, max 2**. At default:
  train Monday, rest Tuesday, train Wednesday = streak continues; skip
  Wednesday too (2 consecutive days without a workout) and it ends.
  The at-risk alert fires on the due day (Wednesday evening here), the
  last day to train before the break.
- Home card shows "N-workout streak", longest chain, last workout and
  rest status ("Rest day 1 of 2 — streak safe", "Last rest day — train
  tomorrow to keep your streak", "Train today to save your streak" only
  on the deadline day). Milestones renamed 7/30/100-**Workout** Streak
  (sessions in one chain, rest days allowed); existing badge ids and
  earned state carry over, no data loss.
- **No notification spam on rest days:** the streak-at-risk alert fires
  only on the deadline-day evening ("Your 12-workout streak ends
  tonight 🔥 Rest days are done — one session saves it"), and the daily
  reminder is now a comeback nudge skipped on safe rest days and on the
  deadline day when the streak alert covers it. Weekly goal and active
  weeks unchanged. Package, signing key, data key and permissions
  unchanged — installs as an update with all data preserved.

## v1.6.0 — 2026-12-28

### Added
- **Motivation system:** day streaks (today pending does not break the
  streak until midnight), longest streak, active weeks, Mon–Sun weekly
  goal (default 4 workouts, editable) with week dots + progress bar on a
  Home motivation card, state-aware motivational lines, and 8 milestone
  badges in Profile (first workout, 7/30/100-day streaks, 10/50/100
  workouts, weekly goal) with earned/locked progress.
- **Offline notifications** with the Pyrah icon: streak-at-risk evening
  alert (default 7 PM, only when a streak is alive and today has no
  workout yet), daily workout reminder (default 6 PM, skipped when
  already trained), milestone celebrations, and a test-notification
  button. Settings in Profile: master/per-type toggles, reminder and
  alert times, weekly goal. Android 13+ permission is requested only
  after an in-app explanation; denial leaves the app fully working.
  Inexact alarms (no exact-alarm permission) reschedule after firing,
  reboot, app update and clock changes; each alert fires at most once
  per day and is re-checked at fire time, so logging a workout
  suppresses that evening's alert. Tapping a notification opens
  Workout/Home/Profile.
- **Live workout notification:** starting a routine/empty workout shows
  an ongoing foreground-service notification (Pyrah icon, routine +
  current exercise, "Exercise 3 of 6 • Set 2 of 4 • Next: …", elapsed
  chronometer, completed-sets progress bar). It updates as sets and
  exercises complete, persists when the app is closed/backgrounded/
  killed and across reboot while the workout is incomplete, opens the
  active workout on tap, and is removed immediately on Finish (a
  separate "Workout complete" notification celebrates instead) or
  Discard. Toggle in Profile → Motivation & Notifications. Uses a
  `specialUse` foreground service (`FOREGROUND_SERVICE` +
  `FOREGROUND_SERVICE_SPECIAL_USE` permissions); if notification
  permission is denied the workout works normally and the notification
  simply stays hidden. Still no INTERNET permission. Package id,
  signing key and data key unchanged — installs as an update with all
  data preserved; old backups gain the new settings defaults on import.

## v1.5.3 — 2026-12-28

### Changed
- **original Pyrah logo, used everywhere:** sharp white P loaded
  like a barbell with red/white plates on black, PYRAH wordmark with a
  red triangle in the A. Launcher icon is the P+barbell mark cropped
  and enlarged on black; the full logo appears in the Profile brand
  block, the mark in the app header, and the full logo heads the
  README. Brand assets in `assets/branding/` (original artwork,
  safe for the public repo). Tagline "Train with purpose." and brand
  line "FITNESS • STRENGTH • PROGRESS" unchanged. Package id, signing
  key and on-device data key unchanged, so v1.5.3 installs as an
  update over v1.5.2 with all data preserved.

## v1.5.2 — 2026-12-28

### Changed
- **Locked Pyrah branding:** tagline is now "Train with purpose." with
  the brand line "FITNESS • STRENGTH • PROGRESS" in the in-app logo
  block, Profile about section and README header. Red/black/white
  theme and refined plate+flame logo unchanged. Package id, signing
  key and on-device data key unchanged, so v1.5.2 installs as an
  update over v1.5.1 with all data preserved.

## v1.5.1 — 2026-12-28

### Changed
- **Refined launcher logo, same theme:** red weight-plate ring with flame
  centre on black, redrawn bolder and cleaner — plate fills more of the
  icon, sharper asymmetric flame silhouette, smaller white core, subtler
  bolt holes, thin white rim. Readable at launcher size and in circle
  mask. Package id, signing key and on-device data key unchanged, so
  v1.5.1 installs as an update over v1.5.0 with all data preserved.

## v1.5.0 — 2026-12-28

### Changed
- **Renamed to Pyrah** (Pyra = fire + H; tagline
  "Train in fire"). New launcher icon: red weight-plate ring with a flame
  centre on black. Launcher label, in-app branding, backup filename and
  docs updated. Package id, signing key and on-device data key are
  unchanged at the time, so v1.5.0 installed as an update and all
  routines/workouts/settings are preserved.
- Re-verified the 2026-12-28 bug list in this build: compact
  single-row rest timer (time never covered), exercise-detail back
  restores scroll position, built-in routines show exercise photos,
  back navigation never loops (back at Home exits), delete-routine
  option with My Routines starting empty, no duplicate photo button,
  red/black/white theme.

## v1.4.1 — 2026-12-28

### Fixed (phone screenshot feedback, 2026-12-28)
- **Rest timer bar internal layout:** v1.4.0 fixed the bar's position but
  its insides still broke at phone width — giant tall bar, stopwatch
  stacked above a "1:55" time overlapped by the "-15s" button. Root
  cause: `#restbar` used `flex-wrap:wrap`, the time sat in a shrinkable
  `.grow` block that wrapped icon/time/"rest" into a column, and the
  controls used generic `.btn.sm` styles. The bar is now a compact
  single nowrap row (fixed 68px height): fixed-width clock block with
  tabular 21px time that cannot shrink, plus scoped `.rest-btn` pills
  (-15s / +15s / Pause / red Skip, 44px tall, 14px font) that share the
  leftover width. Fits 320px viewports. Also locked
  `-webkit-text-size-adjust:100%` against WebView font inflation and
  scoped modal/rep-counter sheet buttons compact.

## v1.4.0 — 2026-12-28

### Changed
- **Red / black / white theme** app-wide: black background, white text,
  red accent (buttons, active tab, Finish, exercise titles, selected
  filter chips, favorite star, completed-set check + row tint, rest
  timer border, charts). Blue and green accents removed. Hevy-style
  layout/UX unchanged.

### Fixed (phone screenshot feedback, 2026-12-28)
- **Rest timer overlapped the UI:** the timer bar was fixed at a
  hard-coded offset with no reserved space, covering set rows / Add Set /
  Add Exercise. It now sits above the bottom tab bar (offset derived
  from the `--tabbar-h` CSS variable + safe-area inset), page content
  gets extra bottom padding while the timer is active
  (`body.rest-active`), controls wrap on narrow screens, and z-index is
  ordered nav < timer < modal < toast.
- **Duplicate photo button removed:** the framed-picture button at the
  top-right of each active-workout exercise card is gone. Tapping the
  exercise photo thumbnail or name still opens the form guide with
  START/FINISH photos.
- **My Routines starts empty:** fresh installs no longer seed
  Push/Pull/Legs into My Routines — create your own or copy a built-in.
  One-time migration removes the untouched seeded routines from
  v1.0–v1.3 installs (exact name + exercise/sets/reps/rest match);
  edited, renamed, user-created and copied routines are preserved.
  Home and the Workout tab show a "No routines yet" empty state with
  Create Routine / Browse Built-in Routines actions.

### Added
- **Delete routines from My Routines:** ⋯ menu on each My Routines card
  (Edit / Duplicate / Delete) plus the existing Delete on routine
  detail, both behind a confirm dialog naming the routine. Built-in
  routines are templates and cannot be deleted.

## v1.3.0 — 2026-12-28

### Changed
- **Hevy-style UI/UX redesign** (layout/UX patterns only; Pyrah name
  and branding kept, no social feed): bottom tab bar is now
  Home / Workout / Exercises / Profile. Home has a greeting, weekly
  activity summary, prominent Start Workout button, routine quick-start
  cards with photo strips, and recent workouts. The Workout tab has
  Start Empty Workout, My Routines, and Built-in Routines (Push / Pull /
  Legs / Upper Body / Full Body templates you can preview, start, or copy
  to My Routines). Exercise detail shows large START/FINISH photos, PR /
  est. 1RM / sessions, how-to cues, history and progress chart. The
  active workout uses a SET | PREVIOUS | KG | REPS | RPE | ✓ table with
  green completed rows, check circles, Add Set, rest timer, and a Finish
  button in the header. Stats, history, measurements, calculators,
  settings, backup and credits live under Profile. Modern dark theme:
  near-black background, dark grey cards, blue accent, green completion.
- Exercise list thumbnails lazy-load (`loading="lazy"`, async decode) so
  the 166-exercise list stays smooth.

### Fixed (phone-test bugs, 2026-12-28)
- **Scroll position lost:** opening an exercise and going back jumped to
  the top of the list. Navigation now saves each screen's scroll
  position (and search/filter state) and restores it on back — for the
  exercise list, routines, history, and every list → detail → back path.
- **Built-in routines had no exercise photos:** every exercise row now
  shows a photo thumbnail (RepDB or illustration fallback) — built-in and
  user routines, routine detail/edit, workout, exercise picker, history,
  PR list, and routine/recent-workout cards. Tapping a routine row opens
  the exercise detail; back returns to the routine at the same scroll.
- **Back button looped and never closed the app:** navigation was
  inferred from screen changes, which could accumulate a cyclic stack.
  Rewritten as an explicit stack state machine: tabs are roots and
  switching tab resets the stack; back pops exactly one level; back at a
  non-Home tab root goes Home; back at Home exits. Modals, sheets, the
  picker and the rep counter close first; back from an active workout
  goes Home with the workout preserved (resume banner), next back exits.
  Regression tests simulate the exact reported sequences plus 60 rounds
  of random navigation proving back always terminates in exit.
- Existing data from v1.0–v1.2 loads unchanged (same `pyrah_v1`
  schema, same signing key); covered by `tests/compat.test.js`.

## v1.2.0 — 2026-12-28

### Added
- **Real exercise photos (RepDB free tier):** 142 of 166 built-in
  exercises now show START/FINISH photos (single-position for holds) on
  the exercise page, as list thumbnails, and in the workout Form guide.
  Photos are resized to 384px WebP and bundled in the APK (~2.5 MB), so
  they work fully offline; no INTERNET permission, no API key.
  The other 24 exercises (no correct RepDB match) and custom exercises
  keep the original SVG illustrations. Attribution "Exercise data by
  RepDB (repdb.co)" shown in More → Credits, under photos, and in README.
- `repdb-mapping.json` (seed exercise → RepDB id) and
  `scripts/fetch-repdb-images.py` to reproduce the bundled photos.
  RepDB images are gitignored and never committed to this repo, per the
  free-tier license (in-app use only, no dataset redistribution).

## v1.1.0 — 2026-12-28

### Added
- **Offline exercise photos:** original two-panel START/FINISH
  illustrations for all 166 built-in exercises (111 pose templates,
  equipment drawn per exercise, target muscle highlighted), thumbnails in
  the exercise list, and a Form guide button during workouts. Custom
  exercises get an illustration from their muscle group + equipment.
  Illustrations are generated in-app as SVG — no downloads, works fully
  offline.

### Changed
- Removed the YouTube "Watch form video" buttons (replaced by the offline
  illustrations above) and dropped the Android INTERNET permission — the
  app is now fully offline.

### Fixed
- **Back button:** pressing Android back/gesture from an inner screen now
  returns to the previous screen instead of closing the app. Priority:
  close open sheet/modal (including the rep counter) → cancel exercise
  picker → previous screen → tab root to Home → exit only at Home. Back
  from an active workout goes Home without discarding the workout.

## v1.0.0 — 2026-12-24

First release. A private, offline-first workout tracker with no social
feed, no account and no paywall.

### Added
- 166 built-in exercises (chest, back, legs, shoulders, arms, core,
  cardio, full body) with search, muscle/equipment filters, favorites,
  secondary muscles and form cues
- "Watch form video" button on every exercise — opens a YouTube
  form-demo search externally (needs internet; logging is offline)
- Unlimited routines (create/edit/duplicate/delete/reorder) with
  Push/Pull/Legs starter routines
- Unlimited custom exercises (create/edit/delete)
- Workout logging: weight/reps/RPE, warm-up/normal/drop/failure set
  types, previous performance, progressive-overload targets, supersets,
  notes, duration timer, finish summary with PR detection
- Manual tap-to-count rep counter per set (fills reps, completes the set,
  starts the rest timer)
- Rest timer with auto-start, pause/skip/±15s, beep + vibration
- History with detail view, repeat and delete
- All-time stats: totals, weekly sets per muscle group, per-exercise
  estimated-1RM chart, PR list
- Body measurements log with weight chart
- Plate, warm-up set and estimated-1RM calculators
- kg/lb toggle, default rest setting, JSON export/import backup via
  system file picker, reset-all-data
- Dark gym-friendly UI, large tap targets, screen stays on while open
- Local-only storage (`pyrah_v1` schema); no account, ads or tracking
