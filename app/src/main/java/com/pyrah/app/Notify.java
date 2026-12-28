package com.pyrah.app;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.BitmapFactory;
import android.os.Build;

import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;

/**
 * Offline motivation notifications for Pyrah.
 *
 * The web UI syncs a small state snapshot (settings + training
 * streak + last workout day + streak deadline day) through the JS bridge whenever anything changes.
 * Alarms are inexact (setAndAllowWhileIdle) so no exact-alarm
 * permission is needed; they are rescheduled after every firing,
 * after reboot (BootReceiver) and after every settings/workout
 * change. At fire time the receiver re-checks the snapshot, so a
 * workout logged after scheduling correctly suppresses the alert.
 * Each alert type fires at most once per calendar day (dedupe keys
 * in SharedPreferences). No INTERNET permission is involved.
 */
public final class Notify {
    static final String PREFS = "pyrah_notify";
    static final String CH_REMINDER = "pyrah_reminders";
    static final String CH_STREAK = "pyrah_streak";
    static final String CH_MILESTONE = "pyrah_milestones";
    static final int ID_REMINDER = 6101;
    static final int ID_STREAK = 6102;
    static final int ID_MILESTONE = 6103;
    static final int ID_TEST = 6104;
    static final int ID_BACKUP = 6105;
    private static final int REQ_REMINDER = 7101;
    private static final int REQ_STREAK = 7102;
    private static final int REQ_BACKUP = 7103;

    private Notify() {}

    static SharedPreferences prefs(Context ctx) {
        return ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static String todayKey() {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
    }

    /** Store the JS-synced snapshot and (re)schedule both daily alarms. */
    static void syncAndSchedule(Context ctx, String json) {
        try {
            JSONObject o = new JSONObject(json);
            prefs(ctx).edit()
                    .putBoolean("enabled", o.optBoolean("enabled", true))
                    .putBoolean("reminder", o.optBoolean("reminder", true))
                    .putString("reminderTime", o.optString("reminderTime", "18:00"))
                    .putBoolean("streakAlert", o.optBoolean("streakAlert", true))
                    .putString("streakAlertTime", o.optString("streakAlertTime", "19:00"))
                    .putInt("streakWorkouts", o.optInt("streakWorkouts", 0))
                    .putInt("restAllowance", o.optInt("restAllowance", 1))
                    .putString("streakDeadlineDay",
                            o.optString("streakDeadlineDay", ""))
                    .putString("lastWorkoutDay", o.optString("lastWorkoutDay", ""))
                    .putBoolean("backupEnabled", o.optBoolean("backupEnabled", false))
                    .putLong("backupLastAt", o.optLong("backupLastAt", 0))
                    .putLong("backupNudgeDismissedAt",
                            o.optLong("backupNudgeDismissedAt", 0))
                    .putBoolean("hasWorkouts", o.optBoolean("hasWorkouts", false))
                    .apply();
        } catch (Exception ignored) {
        }
        scheduleAll(ctx);
    }

    static void scheduleAll(Context ctx) {
        SharedPreferences p = prefs(ctx);
        boolean enabled = p.getBoolean("enabled", true);
        scheduleOne(ctx, REQ_REMINDER, "reminder",
                enabled && p.getBoolean("reminder", true),
                p.getString("reminderTime", "18:00"));
        scheduleOne(ctx, REQ_STREAK, "streak",
                enabled && p.getBoolean("streakAlert", true),
                p.getString("streakAlertTime", "19:00"));
        scheduleOne(ctx, REQ_BACKUP, "backup", enabled, "18:30");
    }

    private static void scheduleOne(Context ctx, int req, String type,
                                    boolean on, String hhmm) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        Intent intent = new Intent(ctx, ReminderReceiver.class);
        intent.putExtra("type", type);
        PendingIntent pi = PendingIntent.getBroadcast(ctx, req, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        am.cancel(pi);
        if (!on) return;
        long trigger = nextOccurrence(hhmm);
        try {
            // Inexact but wake-capable: no SCHEDULE_EXACT_ALARM needed.
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, trigger, pi);
        } catch (Exception e) {
            try {
                am.set(AlarmManager.RTC_WAKEUP, trigger, pi);
            } catch (Exception ignored) {
            }
        }
    }

    /** Next local occurrence of HH:mm, today if still ahead, else tomorrow. */
    static long nextOccurrence(String hhmm) {
        int hour = 18, minute = 0;
        try {
            String[] parts = hhmm.split(":");
            hour = Integer.parseInt(parts[0]);
            minute = Integer.parseInt(parts[1]);
        } catch (Exception ignored) {
        }
        Calendar c = Calendar.getInstance();
        c.set(Calendar.HOUR_OF_DAY, hour);
        c.set(Calendar.MINUTE, minute);
        c.set(Calendar.SECOND, 0);
        c.set(Calendar.MILLISECOND, 0);
        if (c.getTimeInMillis() <= System.currentTimeMillis()) {
            c.add(Calendar.DAY_OF_YEAR, 1);
        }
        return c.getTimeInMillis();
    }

    static void ensureChannels(Context ctx) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm =
                (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        nm.createNotificationChannel(new NotificationChannel(
                CH_REMINDER, "Workout reminders", NotificationManager.IMPORTANCE_DEFAULT));
        nm.createNotificationChannel(new NotificationChannel(
                CH_STREAK, "Streak alerts", NotificationManager.IMPORTANCE_HIGH));
        nm.createNotificationChannel(new NotificationChannel(
                CH_MILESTONE, "Milestones", NotificationManager.IMPORTANCE_DEFAULT));
        NotificationChannel live = new NotificationChannel(
                WorkoutService.CH_LIVE, "Live workout",
                NotificationManager.IMPORTANCE_LOW);
        live.setShowBadge(false);
        nm.createNotificationChannel(live);
    }

    /** Store the live-workout snapshot and start/refresh the FGS. */
    static void updateLiveWorkout(Context ctx, String json) {
        try {
            JSONObject o = new JSONObject(json);
            prefs(ctx).edit()
                    .putBoolean("liveActive", true)
                    .putString("liveTitle", o.optString("title", "Workout"))
                    .putString("liveExercise", o.optString("exercise", ""))
                    .putString("liveBody", o.optString("body", ""))
                    .putString("liveSubText", o.optString("subText", ""))
                    .putInt("liveDoneSets", o.optInt("doneSets", 0))
                    .putInt("liveTotalSets", o.optInt("totalSets", 1))
                    .putLong("liveStartedAt",
                            o.optLong("startedAt", System.currentTimeMillis()))
                    .apply();
        } catch (Exception ignored) {
            return;
        }
        WorkoutService.start(ctx);
        // If the service was already running, refresh its notification.
        NotificationManager nm = (NotificationManager)
                ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            try {
                nm.notify(WorkoutService.ID_LIVE,
                        WorkoutService.buildNotification(ctx));
            } catch (SecurityException ignored) {
            }
        }
    }

    static void stopLiveWorkout(Context ctx) {
        prefs(ctx).edit().putBoolean("liveActive", false).apply();
        WorkoutService.stop(ctx);
        NotificationManager nm = (NotificationManager)
                ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) nm.cancel(WorkoutService.ID_LIVE);
    }

    static void show(Context ctx, int id, String channel, String title,
                     String body, String openScreen) {
        ensureChannels(ctx);
        Intent open = new Intent(ctx, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK
                | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        open.putExtra("open_screen", openScreen);
        PendingIntent pi = PendingIntent.getActivity(ctx, id, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? new Notification.Builder(ctx, channel)
                : new Notification.Builder(ctx);
        int iconId = ctx.getResources().getIdentifier(
                "ic_launcher", "mipmap", ctx.getPackageName());
        b.setSmallIcon(iconId)
                .setLargeIcon(BitmapFactory.decodeResource(
                        ctx.getResources(), iconId))
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(new Notification.BigTextStyle().bigText(body))
                .setColor(0xFFE50914)
                .setAutoCancel(true)
                .setContentIntent(pi);
        NotificationManager nm =
                (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            try {
                nm.notify(id, b.build());
            } catch (SecurityException ignored) {
                // POST_NOTIFICATIONS not granted: stay silent, app still works.
            }
        }
    }
}
