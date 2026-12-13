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

/* Reminders on the home screen: the same glass pill as the «وِرد» strip,
   showing what is due instead of Samsung's own reminders pill. */
public class ReminderWidgetProvider extends AppWidgetProvider {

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
        if (intent != null && TodayWidgetProvider.ACTION_REFRESH.equals(intent.getAction())) {
            WidgetUpdater.refreshAll(c);
        }
    }

    static void render(Context c, AppWidgetManager m, int id) {
        int w = 250, h = 40;
        try {
            Bundle o = m.getAppWidgetOptions(id);
            w = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 250);
            h = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 40);
        } catch (Exception e) {
            /* keep the defaults */
        }

        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_reminder);
        JSONObject d = WidgetData.readJson(c);
        long now = System.currentTimeMillis();
        int count = d.optInt("remCount", 0);
        String next = d.optString("remNext", "");
        String at = d.optString("remAt", "");
        /* counted here against the device clock, so a reminder drops off when it is due
           and yesterday's reminders do not sit on the pill until the app opens */
        JSONArray due = WidgetLive.dueReminders(d, now);
        if (due != null) {
            count = due.length();
            JSONObject first = due.optJSONObject(0);
            next = first == null ? "" : first.optString("title", "");
            at = first == null ? "" : WidgetLive.timeLabel(first.optLong("at", 0L));
        }
        boolean square = w < 100;
        /* two lines only where the pill is tall and wide enough to hold them without clipping */
        boolean roomy = h >= 60 && w >= 150;

        String text;
        if (count <= 0) {
            text = square ? "\u2713" : (roomy ? "All reminders done" : "All done");
        } else if (count == 1 && !square) {
            text = next;
        } else {
            text = square ? String.valueOf(count)
                : (roomy ? count + " reminders" + (at.length() > 0 ? "\n" + at : "")
                        : count + " due");
        }
        v.setTextViewText(R.id.rem_text, boldFigures(text));
        /* the square stands alone beside another widget, so it carries the mark larger */
        v.setTextViewTextSize(R.id.rem_text, android.util.TypedValue.COMPLEX_UNIT_SP, square ? 20 : 13);

        /* the slider thins the glass instead of fading the text */
        int op = WidgetData.opacity(c, id);
        int bg = op >= 85 ? R.drawable.w_glass_100
            : (op >= 60 ? R.drawable.w_glass_70
            : (op >= 35 ? R.drawable.w_glass_45 : R.drawable.w_glass_20));
        v.setInt(R.id.rem_root, "setBackgroundResource", bg);

        v.setOnClickPendingIntent(R.id.rem_root, WidgetUpdater.openApp(c, 231, "reminders"));
        m.updateAppWidget(id, v);
    }

    /* the figures carry the same weight as the Samsung date and temperature; the prose stays regular */
    static CharSequence boldFigures(String s) {
        if (s == null || s.length() == 0) return s;
        android.text.SpannableString sp = new android.text.SpannableString(s);
        int i = 0;
        while (i < s.length()) {
            if (!isFigure(s.charAt(i))) { i++; continue; }
            int j = i;
            while (j < s.length() && isFigure(s.charAt(j))) j++;
            sp.setSpan(new android.text.style.StyleSpan(android.graphics.Typeface.BOLD),
                i, j, android.text.Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
            i = j;
        }
        return sp;
    }

    private static boolean isFigure(char c) {
        return (c >= '0' && c <= '9') || c == '\u00b0' || c == '\u2713';
    }

    static int[] ids(Context c) {
        return AppWidgetManager.getInstance(c)
            .getAppWidgetIds(new ComponentName(c, ReminderWidgetProvider.class));
    }
}
