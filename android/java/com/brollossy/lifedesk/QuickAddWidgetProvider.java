package com.brollossy.lifedesk;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;

/* One row of buttons that open the app straight on the add form. */
public class QuickAddWidgetProvider extends AppWidgetProvider {

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        for (int id : ids) render(c, m, id);
        WidgetRefresh.arm(c);
    }

    @Override
    public void onReceive(Context c, Intent intent) {
        super.onReceive(c, intent);
        if (intent != null && TodayWidgetProvider.ACTION_REFRESH.equals(intent.getAction())) {
            WidgetUpdater.refreshAll(c);
        }
    }

    static void render(Context c, AppWidgetManager m, int id) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_quick);
        v.setOnClickPendingIntent(R.id.quick_task, add(c, "work", 300));
        v.setOnClickPendingIntent(R.id.quick_reminder, add(c, "reminders", 301));
        v.setOnClickPendingIntent(R.id.quick_expense, add(c, "expenses", 302));
        v.setOnClickPendingIntent(R.id.quick_event, add(c, "events", 303));
        v.setFloat(R.id.quick_root, "setAlpha", WidgetData.opacity(c, id) / 100f);
        m.updateAppWidget(id, v);
    }

    private static PendingIntent add(Context c, String coll, int req) {
        Intent i = new Intent(c, MainActivity.class);
        i.setAction(Intent.ACTION_VIEW);
        i.putExtra(MainActivity.EXTRA_QUICK_ADD, coll);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (android.os.Build.VERSION.SDK_INT >= 23) flags |= PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getActivity(c, req, i, flags);
    }

    static int[] ids(Context c) {
        return AppWidgetManager.getInstance(c)
            .getAppWidgetIds(new ComponentName(c, QuickAddWidgetProvider.class));
    }
}
