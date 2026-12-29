package com.pyrah.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

import java.util.Calendar;

/**
 * Fires for the daily reminder / streak-at-risk alarms. Training
 * streak rule: rest days within the allowance never trigger anything.
 * The streak alert fires ONLY on the deadline day (last workout +
 * allowance + 1 days) when the chain would break at midnight. The
 * daily reminder is a comeback nudge: skipped on safe rest days and
 * on the deadline day when the streak alert covers it. Re-checks the
 * synced snapshot at fire time, dedupes to once per day per type,
 * then reschedules tomorrow's alarms.
 */
public class ReminderReceiver extends BroadcastReceiver {
    // Contextual, guilt-free copy. Exact smart-message strings are
    // used for missed-session and returned-after-break states.
    private static final String[] REMINDERS = {
            "Today is a good day for one session. Train with purpose.",
            "A new session, a clean start. Pyrah is ready when you are.",
            "Progress is built on ordinary days like today.",
            "One session at a time. Consistency is doing its work."
    };

    @Override
    public void onReceive(Context ctx, Intent intent) {
        String type = intent != null ? intent.getStringExtra("type") : null;
        SharedPreferences p = Notify.prefs(ctx);
        String today = Notify.todayKey();
        boolean trainedToday = today.equals(p.getString("lastWorkoutDay", ""));
        boolean enabled = p.getBoolean("enabled", true);

        String deadline = p.getString("streakDeadlineDay", "");
        boolean streakAlive = p.getInt("streakWorkouts", 0) > 0
                && !deadline.isEmpty();
        boolean deadlineToday = streakAlive && today.equals(deadline);
        // Safe rest day: chain alive, deadline still in the future.
        boolean safeRestDay = streakAlive && today.compareTo(deadline) < 0;
        if (enabled && !trainedToday) {
            if ("streak".equals(type)
                    && p.getBoolean("streakAlert", true)
                    && deadlineToday
                    && !today.equals(p.getString("lastStreakAlertDay", ""))) {
                int workouts = p.getInt("streakWorkouts", 0);
                Notify.show(ctx, Notify.ID_STREAK, Notify.CH_STREAK,
                        "Pyrah 🔥 Streak at risk",
                        "Your " + workouts + "-workout streak ends tonight 🔥 "
                                + "Rest days are done — one session saves it. "
                                + "Train with purpose.",
                        "workoutTab");
                p.edit().putString("lastStreakAlertDay", today).apply();
            } else if ("reminder".equals(type)
                    && p.getBoolean("reminder", true)
                    && !safeRestDay
                    && !(deadlineToday && p.getBoolean("streakAlert", true))
                    && !today.equals(p.getString("lastReminderDay", ""))) {
                int idx = Calendar.getInstance().get(Calendar.DAY_OF_YEAR)
                        % REMINDERS.length;
                String body = REMINDERS[idx];
                long daysSince = daysBetween(
                        p.getString("lastWorkoutDay", ""), today);
                int allowance = p.getInt("restAllowance", 1);
                if (daysSince >= 7) {
                    body = "Welcome back. Start where you are.";
                } else if (daysSince == allowance + 2) {
                    // Day after the due day: a session was missed.
                    body = "One missed session doesn't erase progress.";
                }
                Notify.show(ctx, Notify.ID_REMINDER, Notify.CH_REMINDER,
                        "Pyrah — Train with purpose.", body, "workoutTab");
                p.edit().putString("lastReminderDay", today).apply();
            }
        }
        if (enabled && "backup".equals(type)) {
            long now = System.currentTimeMillis();
            long monthMs = 30L * 24 * 3600 * 1000;
            boolean dismissedRecently = now
                    - p.getLong("backupNudgeDismissedAt", 0) < monthMs
                    && p.getLong("backupNudgeDismissedAt", 0) > 0;
            boolean needsBackup = p.getBoolean("hasWorkouts", false)
                    && (!p.getBoolean("backupEnabled", false)
                        || p.getLong("backupLastAt", 0) == 0
                        || now - p.getLong("backupLastAt", 0) > monthMs);
            String monthKey = today.substring(0, 7);
            if (needsBackup && !dismissedRecently
                    && !monthKey.equals(p.getString("lastBackupReminderMonth", ""))) {
                Notify.show(ctx, Notify.ID_BACKUP, Notify.CH_REMINDER,
                        "Pyrah 🛡️ Protect your history",
                        "Your data lives only on this phone. Set up automatic "
                                + "local backup in Profile so uninstalling or "
                                + "changing phones cannot lose it.",
                        "profile");
                p.edit().putString("lastBackupReminderMonth", monthKey).apply();
            }
        }
        // Always roll the alarms forward to tomorrow.
        Notify.scheduleAll(ctx);
    }

    private static long daysBetween(String fromKey, String toKey) {
        try {
            java.text.SimpleDateFormat f =
                    new java.text.SimpleDateFormat("yyyy-MM-dd",
                            java.util.Locale.US);
            long from = f.parse(fromKey).getTime();
            long to = f.parse(toKey).getTime();
            return Math.round((to - from) / 86400000.0);
        } catch (Exception e) {
            return -1;
        }
    }
}
