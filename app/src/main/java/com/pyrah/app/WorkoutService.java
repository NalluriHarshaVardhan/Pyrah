package com.pyrah.app;

import android.app.Notification;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.graphics.BitmapFactory;
import android.os.Build;
import android.os.IBinder;

/**
 * Foreground service keeping the live workout notification present
 * while a workout is incomplete — including when the app is
 * backgrounded or its UI process is killed. Content snapshot lives in
 * SharedPreferences (synced by the web UI on every change), so a
 * sticky restart or a boot restore rebuilds the same notification
 * without needing the WebView. Elapsed time uses the notification
 * chronometer, so it stays correct with no periodic wakeups.
 * Stopped immediately on Finish/Discard via the JS bridge.
 */
public class WorkoutService extends Service {
    static final int ID_LIVE = 6105;
    static final String CH_LIVE = "pyrah_live_workout";

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        SharedPreferences p = Notify.prefs(this);
        if (!p.getBoolean("liveActive", false)) {
            stopSelf();
            return START_NOT_STICKY;
        }
        Notification n = buildNotification(this);
        try {
            if (Build.VERSION.SDK_INT >= 34) {
                startForeground(ID_LIVE, n,
                        ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
            } else {
                startForeground(ID_LIVE, n);
            }
        } catch (Exception e) {
            // Permission/policy refusal must never break the workout.
            stopSelf();
            return START_NOT_STICKY;
        }
        return START_STICKY;
    }

    static Notification buildNotification(Context ctx) {
        Notify.ensureChannels(ctx);
        SharedPreferences p = Notify.prefs(ctx);
        String title = p.getString("liveTitle", "Workout");
        String exercise = p.getString("liveExercise", "Workout in progress");
        String body = p.getString("liveBody", "");
        String sub = p.getString("liveSubText", "");
        int done = p.getInt("liveDoneSets", 0);
        int total = Math.max(1, p.getInt("liveTotalSets", 1));
        long startedAt = p.getLong("liveStartedAt", System.currentTimeMillis());

        Intent open = new Intent(ctx, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK
                | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        open.putExtra("open_screen", "workout");
        PendingIntent pi = PendingIntent.getActivity(ctx, ID_LIVE, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        int iconId = ctx.getResources().getIdentifier(
                "ic_launcher", "mipmap", ctx.getPackageName());
        Notification.Builder b = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? new Notification.Builder(ctx, CH_LIVE)
                : new Notification.Builder(ctx);
        b.setSmallIcon(iconId)
                .setLargeIcon(BitmapFactory.decodeResource(ctx.getResources(), iconId))
                .setContentTitle(title + " — " + exercise)
                .setContentText(body)
                .setSubText(sub)
                .setStyle(new Notification.BigTextStyle().bigText(body))
                .setProgress(total, done, false)
                .setWhen(startedAt)
                .setUsesChronometer(true)
                .setShowWhen(true)
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setColor(0xFFE50914)
                .setContentIntent(pi);
        return b.build();
    }

    static void start(Context ctx) {
        Intent i = new Intent(ctx, WorkoutService.class);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                ctx.startForegroundService(i);
            } else {
                ctx.startService(i);
            }
        } catch (Exception ignored) {
            // Background-start refusal: notification returns next app open.
        }
    }

    static void stop(Context ctx) {
        try {
            ctx.stopService(new Intent(ctx, WorkoutService.class));
        } catch (Exception ignored) {
        }
    }
}
