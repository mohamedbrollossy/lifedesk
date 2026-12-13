package com.brollossy.lifedesk;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

/* Headline numbers for today, straight from the app's own saved snapshot. */
public class TodayWidgetProvider extends AppWidgetProvider {

    static final String ACTION_REFRESH = "com.brollossy.lifedesk.WIDGET_REFRESH";

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        for (int id : ids) render(c, m, id);
        WidgetRefresh.arm(c);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle options) {
        render(c, m, id);
    }

    @Override
    public void onReceive(Context c, Intent intent) {
        super.onReceive(c, intent);
        if (intent != null && ACTION_REFRESH.equals(intent.getAction())) WidgetUpdater.refreshAll(c);
    }

    static void render(Context c, AppWidgetManager m, int id) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_today);
        JSONObject d = WidgetData.readJson(c);

        long now = System.currentTimeMillis();
        /* the date is worked out here, not taken from the day the app last ran */
        String date = d.optString("day", "").length() > 0 ? WidgetLive.dateLabel(now) : "";
        boolean ready = date.length() > 0;
        v.setTextViewText(R.id.today_date, date);

        int habitsTotal = d.optInt("habitsTotal", 0);
        v.setTextViewText(R.id.today_habits, WidgetLive.habitsDone(d, now) + "/" + habitsTotal);
        v.setTextViewText(R.id.today_tasks, String.valueOf(d.optInt("openTasks", 0)));

        String money = d.optString("money", "");
        String cur = d.optString("moneyCur", "");
        v.setTextViewText(R.id.today_money,
            money.length() > 0 ? (cur.length() > 0 ? money + " " + cur : money) : "0");
        v.setTextViewText(R.id.today_brand, "LIFE DESK");

        String next = d.optString("next", "");
        String nextAt = d.optString("nextAt", "");
        JSONArray due = WidgetLive.dueReminders(d, now);
        if (due != null) {
            JSONObject first = due.optJSONObject(0);
            next = first == null ? "" : first.optString("title", "");
            nextAt = first == null ? "" : WidgetLive.shortDate(first.optLong("at", 0L)) + ", "
                + WidgetLive.timeLabel(first.optLong("at", 0L));
        }
        String line;
        if (!ready) {
            line = "Open the app once and your numbers appear here.";
        } else if (next.length() > 0) {
            line = "Next: " + (nextAt.length() > 0 ? nextAt + " · " : "") + next;
        } else {
            int events = WidgetLive.eventsToday(d, now);
            line = events > 0 ? events + " on the calendar today" : "Nothing scheduled";
        }
        v.setTextViewText(R.id.today_next, line);

        v.setOnClickPendingIntent(R.id.today_root, WidgetUpdater.openApp(c, 100));
        v.setOnClickPendingIntent(R.id.today_gear, WidgetUpdater.openConfig(c, id, 150));
        v.setFloat(R.id.today_root, "setAlpha", WidgetData.opacity(c, id) / 100f);
        m.updateAppWidget(id, v);
    }

    static int[] ids(Context c) {
        return AppWidgetManager.getInstance(c)
            .getAppWidgetIds(new ComponentName(c, TodayWidgetProvider.class));
    }
}
