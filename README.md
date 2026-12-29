# Pyrah

<p align="center"><img src="assets/branding/pyrah-logo.png" alt="Pyrah logo" width="420"></p>

**Train with purpose.**

FITNESS • STRENGTH • PROGRESS

Logo: a sharp white **P** with three rising red bars and a red swoosh
on black; the full lockup reads **PYRAH — TRACK • IMPROVE • ACHIEVE**.
The P mark alone is the launcher app icon; the full logo appears inside
the app (About and first-open name screen, on a black tile in Light mode).
Brand assets live in `assets/branding/` (full logo, mark-only, and
512px launcher icon).

A private, offline-first workout tracker for Android — all the logging power
of a "pro" gym app, with **no social feed, no followers, no ads, no account,
no login, and no paywall**. Pyrah rewards actual training, never just
opening the app.

Built for lifters who just want to train and log: unlimited routines,
unlimited custom exercises, all-time stats, and a big tap-to-count rep
counter for use mid-set.

## Contents

- [Your name, instead of a login](#your-name-instead-of-a-login)
- [Features](#features)
- [Streaks & weekly goal](#streaks--weekly-goal)
- [Levels & XP](#levels--xp)
- [Personal records](#personal-records)
- [Smart motivational messages](#smart-motivational-messages)
- [Training Calendar](#training-calendar)
- [RPE — how hard a set felt](#rpe--how-hard-a-set-felt)
- [Notifications](#notifications)
- [Body measurements & calculators](#body-measurements--calculators)
- [Profile layout](#profile-layout)
- [Appearance — Dark / Light / System](#appearance--dark--light--system)
- [Install](#install)
- [Privacy & offline](#privacy--offline)
- [Backup & Recovery — please read](#backup--recovery--please-read)
- [Building from source](#building-from-source)
- [Credits](#credits)
- [Changelog](#changelog)

## Your name, instead of a login

On first open Pyrah asks one question: **"What should Pyrah call you?"**
Enter your name once — or skip; nobody is blocked — and Pyrah uses it in
the Home greeting, smart messages, PR/level-up celebrations, and Profile.
There is no account, no password, and no sign-up. Your name stays on your
phone and in your backup file, and you can add or change it anytime in
**Profile → You & Settings**. Existing users get the same one-time,
skippable prompt after updating; their data is untouched.

## Features

- **166 built-in exercises** across chest, back, legs, shoulders, arms,
  core, cardio and full body — with muscle group, equipment, secondary
  muscles and form cues. Search + filter by muscle/equipment, star favorites.
- **Exercise photos (offline):** 142 of the 166 built-in exercises show
  real two-panel **START / FINISH photos** of how to perform the movement
  (single-position photo for holds), thumbnails on every exercise row
  (routines, workout, picker, history), and a Form guide button during
  workouts. The remaining exercises and custom exercises show Pyrah's
  original START/FINISH illustration with the target muscle highlighted.
  Photos are bundled in the app — everything works fully offline in the gym.
- **Hevy-style layout:** Home / Workout / Exercises / Profile tabs,
  weekly activity summary, routine cards with exercise photo strips, and
  a SET | PREVIOUS | KG | REPS | RPE | ✓ workout table with red completed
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
  finish summary with duration, volume, XP gained and new PRs.
- **Rep counter:** big tap-anywhere counting screen per set (tap = +1,
  minus, reset, target display). Done fills the reps into the set, marks it
  complete and starts the rest timer. *This is manual tap counting — it does
  not use the camera.*
- **Rest timer:** auto-starts when you complete a set; adjustable per
  exercise, pause/skip/±15s, beep + vibration when done. Compact
  single-row bar that never covers the sets or bottom tabs.
- **History:** every past workout, full detail view, repeat or delete.
- **All-time stats (no limits):** total workouts/volume/time, sets per
  muscle group (last 7 days), per-exercise estimated-1RM progress chart,
  personal records list.
- **Settings:** your name, kg/lb toggle, default rest time, weekly goal,
  rest-days-allowed (1–2), notification toggles + reminder/alert times +
  test notification, JSON export/import backup, reset data.
- Red / black / white gym-friendly UI with large tap targets and a
  **Thin Line** icon set — inline SVG on a 24px grid, white 1.8px stroke
  with rounded caps/joins and a single red accent detail, on dark tiles.
  No emoji icons anywhere in the UI. Screen stays
  on while the app is open.

## Streaks & weekly goal

Pyrah's streak is a **training streak**, not a daily streak — nobody trains
30 days straight, and rest days are part of progress.

- Every day you complete a workout adds **1** to the chain.
- Rest days do **not** break it: you can take **1 rest day**
  between workouts (default 1, max 2)
  (Profile → Notifications → Rest days allowed in streak).
- Default example: train Monday, rest Tuesday, train Wednesday — streak
  continues. Skip Wednesday too (2 straight days without a workout) and
  the chain ends. Wednesday is the **due day**: the last day to train
  before the streak breaks.
- A **30-workout streak** means 30 sessions in one chain, rest days
  included.
- Home shows the streak, longest chain, rest-day status ("Rest day —
  streak safe", "Last rest day", "Train today to save your streak"),
  last workout, active weeks, Mon–Sun week dots, and weekly-goal progress.
- **Weekly goal:** default **4 workouts per Mon–Sun week**, editable 1–7.
  **Active weeks** counts consecutive weeks with at least one workout.
  Both are bonus targets beside the streak.
- **Milestone badges:** first workout, 7/30/100-workout streaks,
  10/50/100 workouts, weekly goal — earned vs locked with progress in
  Profile → Level, Streak & PRs.

## Levels & XP

XP is earned **only by actual training**. Opening the app earns nothing,
and XP is derived from your workout history, so backdated or deleted
workouts recompute it honestly.

| Action | XP |
|---|---|
| Completed session | 50 |
| Completed working set (warm-ups excluded, max 30 sets/session) | 2 per set |
| Weekly goal hit (Mon–Sun) | 40 per week |
| Streak milestone: 7 / 30 / 100-workout chain | 50 / 150 / 400 |
| Personal record | 25 |

Levels need increasing XP. Home and Profile show your level, an XP
progress bar towards the next level, and a full XP breakdown; crossing a
level celebrates on the finish screen with XP gained.

| Level | Name | Total XP needed |
|---|---|---|
| 1 | Spark | 0 |
| 2 | Ember | 150 |
| 3 | Flame | 400 |
| 4 | Blaze | 800 |
| 5 | Inferno | 1,400 |
| 6 | Wildfire | 2,200 |
| 7 | Solar Flare | 3,300 |
| 8 | Phoenix | 4,800 |
| 9 | Titan Flame | 6,800 |
| 10 | Eternal Flame | 9,500 |

Levels continue past 10 with growing gaps.

## Personal records

When you beat your previous best on an exercise, Pyrah celebrates:
an animated PR moment showing **previous vs new performance** and the
**percentage improvement**. Tracked per exercise, from completed working
sets only:

- heaviest weight,
- most reps at your top weight,
- best estimated 1RM,
- best session volume.

Your **first session** on an exercise sets the baseline — it is never
counted as a PR. Multiple PRs in one workout are all listed. Every PR is
saved in **PR History** (Profile → Level, Streak & PRs, Statistics, and
each exercise page), deduped so reopening or editing never re-celebrates,
and included in your backup.

## Smart motivational messages

Messages match what actually happened — contextual and guilt-free, never
generic filler like "Keep going!":

| Behaviour | Message |
|---|---|
| Completed first workout | Your journey has started. |
| Beat a PR | Stronger than your previous best. |
| Missed a session | One missed session doesn't erase progress. |
| Completed weekly goal | You kept your commitment. |
| Returned after a break | Welcome back. Start where you are. |

Plus rest-day ("Rest is part of training. Your streak is safe."), due-day,
new-week, streak-milestone and level-up variants — on Home, the finish
screen, and notifications. When Pyrah knows your name, celebrations use it.

## Training Calendar

A GitHub-style consistency view (Profile → Training Calendar, also from
Home):

- **26-week heatmap** of your last half year at a glance.
- **Month view** with prev/next/Today navigation, legend, and today ring.
- **Workout days** are red, with intensity by session duration;
  **rest days** inside your allowance are grey planned recovery;
  **missed days** (dashed) are due days that passed without a workout.
  Days after a miss are a neutral break, days before your first workout
  are empty, and today/future are never counted as missed.
- **Tap any day** for detail: workout type (muscle groups), duration,
  sets, and volume — or why a rest/missed day counts the way it does.
- Monthly summary: workout days, rest days, missed due days, sessions,
  training time, and consistency percentage.

## RPE — how hard a set felt

Every exercise starts with **3 sets by default** (built-in routines,
new routines, and exercises added mid-workout); add or remove sets
anytime. Your existing routines and workouts keep their own set counts.

**RPE** means **Rate of Perceived Exertion** — how hard a set felt,
from 1 to 10. Tap **RPE ⓘ** in the workout table for this in-app:

| RPE | Meaning |
|---|---|
| 10 | Max effort — no reps left |
| 9 | 1 rep left |
| 8 | 2 reps left |
| 7 | 3 reps left |

Lower numbers mean the set felt easier. Most working sets land around
RPE 7–9. RPE is **optional** — log it to track effort and progression
(same weight at a lower RPE means you got stronger), skip it anytime.

## Notifications

All notifications work **fully offline**. Permission (Android 13+) is
requested in-app with an explanation first; declining changes nothing else.
Each type can be toggled in Profile → Notifications.

- **Streak-at-risk alert** (default 7 PM, editable): fires **only on the
  due-day evening**, after your rest days are used up — never on a normal
  rest day. Example: *"Your 12-workout streak ends tonight 🔥 Rest days
  are done — one session saves it."* Logging a workout before the alert
  suppresses it.
- **Daily workout reminder** (default 6 PM, editable): a comeback nudge
  with contextual copy, automatically skipped on rest days and on days
  you already trained.
- **Live workout notification:** while a routine is in progress, an
  ongoing notification shows the routine, current exercise,
  "Exercise 3 of 6 • Set 2 of 4", elapsed time and a sets progress bar.
  It stays in the shade even if you close the app, updates as you
  complete sets, tap it to jump back into the workout, and it disappears
  the moment you finish or discard. Finishing posts a separate
  workout-complete celebration instead.
- **Milestone notifications:** when you unlock a badge or set a PR.
- **Backup reminder:** a gentle monthly nudge if automatic backup is not
  set up or the last backup is over a month old.

Alarms are inexact by design (no exact-alarm permission), so in Doze or
battery-saver mode a reminder can arrive some minutes late. The live
workout notification is immediate. Reminders reschedule after reboot,
app update, and timezone/clock changes.

## Body measurements & calculators

- **Body Measurements** (Profile → Measurements): weight, waist, chest,
  arm and thigh over time, with a body-weight chart. Included in backup.
- **Calculators** (Profile → Calculators): plate calculator (what to load
  per side), warm-up set calculator, and estimated 1RM from a set you did.
  Estimates only — use safeties and a spotter for heavy attempts.

## Profile layout

Profile is grouped into short, scannable sections, each opening its own
screen (back returns to Profile, scroll position restored):

- **You** — You & Settings: your name, weight unit, default rest, reset data.
- **Training** — Level, Streak & PRs (XP breakdown, milestones, PR
  history), Statistics, History, Training Calendar, Calculators.
- **Measurements** — Body Measurements.
- **Notifications** — Motivation & Notifications: toggles, reminder/alert
  times, weekly goal, rest days allowed, test notification.
- **Backup & Recovery** — automatic local backup, export/import.
- **Learn** — **How Pyrah Works** (streaks, levels/XP, PRs, calendar,
  notifications, backup, measurements and calculators in plain words)
  and About & Credits.

## Appearance — Dark / Light / System

Pyrah v2.4.0. Choose in **Profile → You & Settings → Appearance**:

- **Dark (default) — Refined Ember:** near-black `#0a0a0b` background,
  warm grey `#17171a` cards, off-white text, and a softer crimson
  `#e5484d` accent used only where it matters (buttons, active states,
  PR/level moments, calendar intensity). Calmer than pure black with
  bright red, and it pairs with the thin-line icons.
- **Light:** off-white `#fafafa` background, white cards, black `#111`
  text, red `#d92323` accent — clean and readable outdoors.
- **System:** follows your phone's dark/light setting and updates live
  if you change it.

Every screen follows the theme — Home, workout, set table, rest timer,
Training Calendar, PR celebration, modals and tab bar. Your choice is
saved on the phone and included in your backup.

## Install

1. Download `Pyrah.apk` from the
   [Releases](../../releases) page of this repository.
2. Open the APK on your Android phone (Android 7.0 / API 24 or newer).
3. If Android asks, allow "Install unknown apps" for your browser/file
   manager, then tap **Install**.
4. Open Pyrah, tell it your name (or skip), and start your first workout.
   No sign-up needed.

> The release APK is debug-signed for personal sideloading (not a Play Store
> build). v2.0.0 is a clean-break fresh install (new package id
> `com.pyrah.app`): it installs beside earlier builds and does not carry
> their on-device data over. To keep history, export JSON from the old
> app, install the new build, import the backup, then uninstall the old app.
> Android may show a standard "unknown app" warning — that is
> expected for any APK installed outside the Play Store. If you ever switch
> to a differently-signed build, export a backup first (Profile → Backup &
> Recovery → Export JSON), uninstall, install the new build, then import.

## Privacy & offline

- **All data stays on your phone.** Workouts, routines, measurements and
  your name are stored only in the app's private on-device storage. There
  is no account, no login, no server, no database, no analytics and no
  tracking. Android cloud/device backup is disabled
  (`android:allowBackup="false"`), so Android Auto Backup and
  device-to-device transfer do not copy Pyrah data off the phone. Backup
  is a local file you control — see **Backup & Recovery** below.
- The app works **fully offline** — logging, routines, stats, calculators,
  exercise photos and notifications included. It does not even hold the
  Android INTERNET permission.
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
**Restore from backup** on the Home screen (or Profile → Backup & Recovery
→ Restore / Import JSON), pick `pyrah-backup.json`, check the preview,
confirm.

- No internet, no account, no broad storage permission — Android's folder
  picker grants access to only the folder you choose, and nothing leaves
  your phone.
- Backup includes your name, routines, workout history, custom exercises,
  PR history, measurements and settings. Exercise photos are built into
  the app, so they are not in the backup.
- Manual JSON export / import still works anytime
  (Profile → Backup & Recovery → Export JSON).
- **Reset Data** is easy to find: **Profile → Reset Data** (also under
  Profile → Backup & Recovery and Profile → You & Settings → Danger
  zone). It erases everything stored in Pyrah on the phone — workouts,
  routines, streak, level/XP, PR history, measurements, name and
  settings — and starts fresh with the name prompt, like a new install.
  You must type `RESET` to confirm, and Pyrah suggests exporting a
  backup first. **Reset does not delete your backup file**:
  `pyrah-backup.json` and dated copies in your chosen folder stay
  untouched and can be restored later (automatic backup turns off after
  reset so the fresh empty app cannot overwrite them). Without a backup
  file, erased data cannot be recovered.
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
bash build.sh                          # produces build/Pyrah.apk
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
bundled only in the distributed APK, never republished as a dataset and
never committed to this repository.

## Changelog

See [CHANGELOG.md](CHANGELOG.md).
