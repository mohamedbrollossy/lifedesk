package com.brollossy.lifedesk;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.Context;
import android.content.Intent;

/* Redraws every placed widget from the snapshot the app last wrote. */
final class WidgetUpdater {

    private WidgetUpdater() { }

    static void refreshAll(Context c) {
        try {
            AppWidgetManager m = AppWidgetManager.getInstance(c);
            for (int id : TodayWidgetProvider.ids(c)) TodayWidgetProvider.render(c, m, id);
            for (int id : WirdWidgetProvider.ids(c)) WirdWidgetProvider.render(c, m, id);
            for (int id : ReminderWidgetProvider.ids(c)) ReminderWidgetProvider.render(c, m, id);
            for (int id : QuickAddWidgetProvider.ids(c)) QuickAddWidgetProvider.render(c, m, id);
        } catch (Exception e) {
            /* a widget refresh must never take the app down */
        }
    }

    static PendingIntent openConfig(Context c, int widgetId, int req) {
        Intent i = new Intent(c, WidgetConfigActivity.class);
        i.putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widgetId);
        i.putExtra(WidgetConfigActivity.EXTRA_RECONFIG, true);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (android.os.Build.VERSION.SDK_INT >= 23) flags |= PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getActivity(c, req + widgetId, i, flags);
    }

    static PendingIntent openApp(Context c, int req) {
        return openApp(c, req, null);
    }

    /* sub: the tab to open inside the app, or null for wherever he left off */
    static PendingIntent openApp(Context c, int req, String sub) {
        Intent i = new Intent(c, MainActivity.class);
        i.setAction(Intent.ACTION_VIEW);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        if (sub != null && sub.length() > 0) i.putExtra(MainActivity.EXTRA_OPEN_SUB, sub);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (android.os.Build.VERSION.SDK_INT >= 23) flags |= PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getActivity(c, req, i, flags);
    }
}
