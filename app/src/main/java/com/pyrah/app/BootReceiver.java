package com.pyrah.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Reschedules motivation alarms and restores the live-workout
 *  notification after reboot / app update / clock change. */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context ctx, Intent intent) {
        Notify.scheduleAll(ctx);
        // An incomplete workout survives reboot: restore its live
        // notification from the persisted snapshot.
        if (Notify.prefs(ctx).getBoolean("liveActive", false)) {
            WorkoutService.start(ctx);
        }
    }
}
