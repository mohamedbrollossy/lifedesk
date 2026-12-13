package com.brollossy.lifedesk;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Puts the reminder alarms back after a reboot or an app update. */
public class BootReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context ctx, Intent intent) {
        String action = intent.getAction();
        if (Intent.ACTION_BOOT_COMPLETED.equals(action) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) {
            ReminderScheduler.restore(ctx);
            WidgetRefresh.arm(ctx);
            WidgetUpdater.refreshAll(ctx);
        }
    }
}
