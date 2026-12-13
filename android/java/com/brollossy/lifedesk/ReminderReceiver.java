package com.brollossy.lifedesk;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

/** Fires a reminder notification and reschedules it when it repeats. */
public class ReminderReceiver extends BroadcastReceiver {

    private static final String CHANNEL = "reminders";

    @Override
    public void onReceive(Context ctx, Intent intent) {
        String id = intent.getStringExtra("id");
        String title = intent.getStringExtra("title");
        String repeat = intent.getStringExtra("repeat");
        if (title == null || title.isEmpty()) title = "Reminder";

        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;

        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, "Reminders", NotificationManager.IMPORTANCE_DEFAULT);
            ch.setDescription("Reminders you set in Life Desk");
            nm.createNotificationChannel(ch);
        }

        Intent open = new Intent(ctx, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= 23) flags |= PendingIntent.FLAG_IMMUTABLE;
        PendingIntent pi = PendingIntent.getActivity(ctx, 0, open, flags);

        Notification n = new Notification.Builder(ctx, CHANNEL)
                .setSmallIcon(R.drawable.ic_notify)
                .setContentTitle("Life Desk")
                .setContentText(title)
                .setStyle(new Notification.BigTextStyle().bigText(title))
                .setAutoCancel(true)
                .setContentIntent(pi)
                .build();
        nm.notify(id == null ? 1 : id.hashCode(), n);

        /* the pill drops the reminder the moment it fires, without the app opening */
        WidgetUpdater.refreshAll(ctx);

        long next = 0L;
        long now = System.currentTimeMillis();
        if ("daily".equals(repeat)) next = now + 24L * 60L * 60L * 1000L;
        else if ("weekly".equals(repeat)) next = now + 7L * 24L * 60L * 60L * 1000L;
        if (next > 0 && id != null) {
            android.app.AlarmManager am = (android.app.AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            if (am != null) {
                am.setAndAllowWhileIdle(android.app.AlarmManager.RTC_WAKEUP, next,
                        ReminderScheduler.pendingFor(ctx, id, title, repeat));
            }
        }
    }
}
