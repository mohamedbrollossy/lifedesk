package com.brollossy.lifedesk;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.SystemClock;

import java.util.Calendar;

/* Keeps the home-screen widgets current with the app closed: a light tick every
   quarter of an hour, and a wake-up just after midnight so a new day shows the
   new day. The widgets also work out the day themselves, so a redraw is enough. */
public class WidgetRefresh extends BroadcastReceiver {

    static final String ACTION_TICK = "com.brollossy.lifedesk.WIDGET_TICK";
    private static final int REQ_TICK = 9100;
    private static final int REQ_DAY = 9101;
    private static final long TICK_MS = 15L * 60L * 1000L;

    @Override
    public void onReceive(Context c, Intent intent) {
        WidgetUpdater.refreshAll(c);
        arm(c);
    }

    private static PendingIntent intent(Context c, int req) {
        Intent i = new Intent(c, WidgetRefresh.class);
        i.setAction(ACTION_TICK);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= 23) flags |= PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getBroadcast(c, req, i, flags);
    }

    /* cheap and safe to call again: every widget update, a reboot, an app update, the app opening */
    static void arm(Context c) {
        try {
            AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return;
            am.setInexactRepeating(AlarmManager.ELAPSED_REALTIME,
                SystemClock.elapsedRealtime() + TICK_MS, TICK_MS, intent(c, REQ_TICK));

            Calendar next = Calendar.getInstance();
            next.add(Calendar.DAY_OF_MONTH, 1);
            next.set(Calendar.HOUR_OF_DAY, 0);
            next.set(Calendar.MINUTE, 1);
            next.set(Calendar.SECOND, 0);
            next.set(Calendar.MILLISECOND, 0);
            PendingIntent day = intent(c, REQ_DAY);
            if (Build.VERSION.SDK_INT >= 23) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next.getTimeInMillis(), day);
            } else {
                am.set(AlarmManager.RTC_WAKEUP, next.getTimeInMillis(), day);
            }
        } catch (Exception e) {
            /* a widget refresh must never take the app down */
        }
    }
}
