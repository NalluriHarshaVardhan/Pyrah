# Pyrah

<p align="center"><img src="assets/branding/pyrah-logo.png" alt="Pyrah logo" width="420"></p>

**Train with purpose.**

FITNESS • STRENGTH • PROGRESS

Logo: a sharp white **P** loaded like a barbell — red and white plates
on both sides, on black. Brand assets live in `assets/branding/`
(full logo, mark-only, and 512px launcher icon).

A private, offline-first workout tracker for Android — all the logging power
of a "pro" gym app, with **no social feed, no followers, no ads, no account,
and no paywall**.

Built for lifters who just want to train and log: unlimited routines,
unlimited custom exercises, all-time stats, and a big tap-to-count rep
counter for use mid-set.

## Features

- **166 built-in exercises** across chest, back, legs, shoulders, arms,
  core, cardio and full body — with muscle group, equipment, secondary
  muscles and form cues. Search + filter by muscle/equipment, star favorites.
- **Exercise photos (offline):** 142 of the 166 built-in exercises show
  real two-panel **START / FINISH photos** of how to perform the movement
  (single-position photo for holds), with a thumbnail in the exercise list
  thumbnails on every exercise row (routines, workout, picker, history),
  and a Form guide button during workouts. The remaining exercises and
  custom exercises show Pyrah's original START/FINISH illustration with
  the target muscle highlighted. Photos are bundled in the app — everything
  works fully offline in the gym.
- **Hevy-style layout:** Home / Workout / Exercises / Profile tabs,
  weekly activity summary, routine cards with exercise photo strips, and
  a SET | PREVIOUS | KG | REPS | ✓ workout table with red completed
  rows, in a red / black / white theme. No social feed — Home shows your
  own recent workouts.
- **Unlimited routines:** create, edit, duplicate, delete (⋯ menu on the
  routine card or Delete on the routine page, with confirmation), reorder
  exercises, set target sets/reps/rest per exercise. My Routines starts
  empty — build your own, or preview the built-in Push / Pull / Legs /
  Upper Body / Full Body templates with exercise photos, start them
  directly, or copy them to My Routines.
- **Unlimited custom exercises:** add your own with muscle group, equipment
  and secondary muscles; edit or delete anytime.
- **Workout logging:** start empty or from a routine; add/remove/reorder
  exercises; sets with weight, reps and RPE; set types (warm-up, normal,
  drop, failure); previous performance shown per exercise; progressive
  overload target for next session; supersets; notes; workout timer;
  finish summary with duration, volume and new PRs.
- **Rep counter:** big tap-anywhere counting screen per set (tap = +1,
  minus, reset, target display). Done fills the reps into the set, marks it
  complete and starts the rest timer. *This is manual tap counting — it does
  not use the camera.*
- **Rest timer:** auto-starts when you complete a set; adjustable per
  exercise, pause/skip/±15s, beep + vibration when done. Compact
  single-row bar that never covers the sets or bottom tabs.
- **Motivation system:** Home training-streak card (🔥 workout streak,
  longest chain, rest-day status, last workout, active weeks, Mon–Sun
  week dots, weekly-goal progress bar and a motivational line that
  changes with your state), milestone badges in Profile (first workout,
  7/30/100-workout streaks, 10/50/100 workouts, weekly goal), and
  offline notifications: a streak-at-risk evening alert **only on the
  deadline day** ("Your 12-workout streak ends tonight 🔥 Rest days are
  done — one session saves it"), a daily comeback reminder at your
  chosen time (skipped on rest days and days you already trained),
  milestone celebrations, and a **live workout notification**: while a
  routine is in progress, an ongoing notification shows the routine,
  current exercise, "Exercise 3 of 6 • Set 2 of 4", elapsed time and a
  sets progress bar — it stays in the shade even if you close the app,
  tap it to jump back into the workout, and it disappears the moment
  you finish or discard. **Training streak rule:** every workout day
  adds 1 to the chain and rest days do not break it — up to **2 rest
  days in a row** (editable 1–2, default 1) are allowed between
  workouts. At the default of 1: train Monday, rest Tuesday, train
  Wednesday and the streak continues; skip Wednesday too (2 straight
  days without a workout) and it ends. The at-risk alert fires on the
  due day — Wednesday evening in this example. Nobody trains
  30 days straight — a 30-workout streak is 30 sessions in one chain,
  rest days included. Weekly goal (default 4, editable) and
  active-weeks remain secondary targets.
- **History:** every past workout, full detail view, repeat or delete.
- **All-time stats (no limits):** total workouts/volume/time, sets per
  muscle group (last 7 days), per-exercise estimated-1RM progress chart,
  personal records list.
- **Body measurements:** weight, waist, chest, arm, thigh + weight chart.
- **Calculators:** plate calculator, warm-up set calculator, estimated 1RM.
- **Settings:** kg/lb toggle, default rest time, weekly goal, rest-days-allowed (1–2), notification
  toggles (incl. live workout) + reminder/alert times + test notification, JSON export/import
  backup, reset all data.
- Red / black / white gym-friendly UI with large tap targets; screen stays on while the
  app is open.

## Install

1. Download `Pyrah.apk` from the
   [Releases](../../releases) page of this repository.
2. Open the APK on your Android phone (Android 7.0 / API 24 or newer).
3. If Android asks, allow "Install unknown apps" for your browser/file
   manager, then tap **Install**.
4. Open Pyrah and start your first workout. No sign-up needed.

> The release APK is debug-signed for personal sideloading (not a Play Store
> build). v2.0.0 is a clean-break fresh install (new package id
> `com.pyrah.app`): it installs beside earlier builds and does not carry
> their on-device data over. To keep history, export JSON from the old
> app, install v2.0.0, import the backup, then uninstall the old app.
> Android may show a standard "unknown app" warning — that is
> expected for any APK installed outside the Play Store. If you ever switch
> to a differently-signed build, export a backup first (Profile → Export JSON),
> uninstall, install the new build, then import.

## Privacy & offline notes

- **All data stays on your phone.** Workouts, routines and measurements are
  stored only in the app's private on-device storage. There is no account,
  no server, no analytics and no tracking. Android cloud/device backup is
  disabled (`android:allowBackup="false"`), so Android Auto Backup and
  device-to-device transfer do not copy Pyrah data off the phone. Backup is
  a local file you control — see **Backup & Recovery** below.
- The app works **fully offline** — logging, routines, stats, calculators,
  exercise photos and notifications included. It does not even hold the
  Android INTERNET permission. Notification permission (Android 13+) is
  requested in-app with an explanation first; declining it changes
  nothing else in the app.
- Because Android backup is disabled, **set up automatic local backup**
  (Profile → Backup & Recovery) so uninstalling, clearing data, or
  changing phones cannot lose your training history.

## Backup & Recovery — please read

**Your Pyrah data lives only on this phone.** There is no account and no
cloud copy. If you uninstall Pyrah, clear its data, or change phones,
your history is gone **unless you have a backup file** — without one, it
cannot be recovered.

**Automatic local backup (recommended, 30 seconds to set up):**

1. Open **Profile → Backup & Recovery → Choose backup folder**.
2. Pick a folder once — `Downloads/Pyrah` is a good choice.
3. Done. Pyrah keeps **`pyrah-backup.json`** updated in that folder after
   every workout and change, plus dated copies of the last 5 days
   (`pyrah-backup-YYYY-MM-DD.json`).

That file sits **outside the app**, so it **survives uninstalling Pyrah**
and clearing app data. To restore: reinstall Pyrah, tap
**Restore from backup** on the Home screen (or Profile → Restore / Import
JSON), pick `pyrah-backup.json`, check the preview, confirm.

- No internet, no account, no broad storage permission — Android's folder
  picker grants access to only the folder you choose, and nothing leaves
  your phone.
- Backup includes routines, workout history, custom exercises,
  measurements and settings. Exercise photos are built into the app, so
  they are not in the backup.
- Manual JSON export / import still works anytime (Profile → Export JSON).
- If the folder is moved/deleted or permission is removed, Pyrah shows a
  warning in Profile and asks you to pick the folder again — workouts are
  never blocked.
- Pyrah reminds you gently if backup is not set up after your first
  workout, or if the last backup is over a month old.

## Building from source

No Gradle needed — the build is a small shell script using `aapt2`,
`javac`, `d8`, `zipalign` and `apksigner` from the Android SDK build-tools,
plus JDK 17. See [DEVELOPER_NOTES.md](DEVELOPER_NOTES.md) for full steps.

```bash
python3 scripts/fetch-repdb-images.py   # optional: bundle exercise photos
./build.sh                              # produces build/Pyrah.apk
```

The exercise photos are not stored in this repository (see Credits);
the fetch script downloads them from the official RepDB dataset and
resizes the ones Pyrah uses. Building without that step still works —
the app falls back to its built-in illustrations.

## Credits

Pyrah by Lava.

Exercise data by RepDB (repdb.co) — https://repdb.co

Exercise photos come from the RepDB free-tier dataset, used inside the
app under its free-tier license with this attribution. The images are
bundled only in the distributed APK, never republished as a dataset.

## Changelog

See [CHANGELOG.md](CHANGELOG.md).
