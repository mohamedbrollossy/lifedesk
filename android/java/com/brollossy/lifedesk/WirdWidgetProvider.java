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

/* «وِرد» on the home screen: tick a check and the app picks it up. */
public class WirdWidgetProvider extends AppWidgetProvider {

    static final String ACTION_TICK = "com.brollossy.lifedesk.WIRD_TICK";
    static final String EXTRA_ID = "wird_id";

    private static final int[] ROW = {R.id.wird_row_1, R.id.wird_row_2, R.id.wird_row_3,
        R.id.wird_row_4, R.id.wird_row_5, R.id.wird_row_6};
    private static final int[] TICK = {R.id.wird_tick_1, R.id.wird_tick_2, R.id.wird_tick_3,
        R.id.wird_tick_4, R.id.wird_tick_5, R.id.wird_tick_6};
    private static final int[] NAME = {R.id.wird_name_1, R.id.wird_name_2, R.id.wird_name_3,
        R.id.wird_name_4, R.id.wird_name_5, R.id.wird_name_6};
    private static final int[] ICON = {R.id.wird_icon_1, R.id.wird_icon_2, R.id.wird_icon_3,
        R.id.wird_icon_4, R.id.wird_icon_5, R.id.wird_icon_6};

    /* a fitting icon per check, by what it is called */
    static int iconFor(String name) {
        if (name == null) return R.drawable.ic_dot;
        if (name.contains("صلا")) return R.drawable.ic_sun;
        if (name.contains("ذكر") || name.contains("أذكار") || name.contains("اذكار")) return R.drawable.ic_sparkles;
        if (name.contains("قرآ") || name.contains("قرا") || name.contains("ختم")) return R.drawable.ic_book_open;
        if (name.contains("صدق")) return R.drawable.ic_hand_heart;
        return R.drawable.ic_dot;
    }

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        for (int id : ids) render(c, m, id);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle options) {
        render(c, m, id);
    }

    @Override
    public void onReceive(Context c, Intent intent) {
        super.onReceive(c, intent);
        if (intent == null) return;
        if (ACTION_TICK.equals(intent.getAction())) {
            String itemId = intent.getStringExtra(EXTRA_ID);
            if (itemId != null) tick(c, itemId);
        } else if (TodayWidgetProvider.ACTION_REFRESH.equals(intent.getAction())) {
            WidgetUpdater.refreshAll(c);
        }
    }

    /* Flip the check here so the widget answers at once, and queue the same
       change for the app to apply to its real data. */
    private static void tick(Context c, String itemId) {
        JSONObject d = WidgetData.readJson(c);
        JSONArray items = d.optJSONArray("wird");
        if (items == null) items = new JSONArray();
        boolean nowDone = false;
        int done = 0;
        try {
            for (int i = 0; i < items.length(); i++) {
                JSONObject it = items.getJSONObject(i);
                if (itemId.equals(it.optString("id"))) {
                    nowDone = !it.optBoolean("done", false);
                    it.put("done", nowDone);
                }
                if (items.getJSONObject(i).optBoolean("done", false)) done++;
            }
            d.put("wird", items);
            d.put("wirdDone", done);
            WidgetData.write(c, d.toString());
            JSONObject action = new JSONObject();
            action.put("op", "wird-set");
            action.put("id", itemId);
            action.put("done", nowDone);
            WidgetData.enqueue(c, action);
        } catch (Exception e) {
            return;
        }
        WidgetUpdater.refreshAll(c);
    }

    /* the size the launcher gives this widget, in dp */
    private static int[] size(AppWidgetManager m, int id) {
        int w = 250, h = 150;
        try {
            Bundle o = m.getAppWidgetOptions(id);
            w = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 250);
            h = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 150);
        } catch (Exception e) {
            /* keep the defaults */
        }
        return new int[]{w, h};
    }

    static void render(Context c, AppWidgetManager m, int id) {
        int[] size = size(m, id);
        int w = size[0];
        int h = size[1];
        JSONObject d = WidgetData.readJson(c);
        JSONArray items = d.optJSONArray("wird");
        int total = items == null ? 0 : items.length();
        int done = 0;
        if (items != null) {
            for (int i = 0; i < total; i++) if (items.optJSONObject(i).optBoolean("done", false)) done++;
        }

        /* small enough to sit beside another widget: the count and a thin bar */
        if (w < 200 || h < 100) {
            renderSmall(c, m, id, total, done, w);
            return;
        }

        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_wird);
        String title = d.optString("wirdName", "");
        v.setTextViewText(R.id.wird_title, title.length() > 0 ? title : "\u0648\u0650\u0631\u062f");

        int rows = visibleRows(m, id);
        v.setTextViewText(R.id.wird_progress, total == 0 ? "" : done + " \u0645\u0646 " + total + " \u062a\u0645");

        for (int i = 0; i < ROW.length; i++) {
            boolean show = i < rows && items != null && i < total;
            if (!show) {
                v.setViewVisibility(ROW[i], android.view.View.GONE);
                continue;
            }
            JSONObject it = items.optJSONObject(i);
            boolean isDone = it.optBoolean("done", false);
            v.setViewVisibility(ROW[i], android.view.View.VISIBLE);
            String itemName = it.optString("name", "");
            v.setTextViewText(NAME[i], itemName);
            v.setImageViewResource(ICON[i], iconFor(itemName));
            v.setInt(TICK[i], "setBackgroundResource",
                isDone ? R.drawable.w_tick_on : R.drawable.w_tick_off);
            v.setOnClickPendingIntent(ROW[i], tickIntent(c, it.optString("id"), 200 + i));
        }

        if (total == 0) {
            v.setViewVisibility(ROW[0], android.view.View.VISIBLE);
            v.setTextViewText(NAME[0], "\u0623\u0636\u0641 \u0628\u0646\u062f \u0645\u0646 \u0627\u0644\u062a\u0637\u0628\u064a\u0642");
            v.setImageViewResource(ICON[0], R.drawable.ic_dot);
            v.setInt(TICK[0], "setBackgroundResource", R.drawable.w_tick_off);
            v.setOnClickPendingIntent(ROW[0], WidgetUpdater.openApp(c, 210, "wird"));
        } else {
            v.setOnClickPendingIntent(R.id.wird_title, WidgetUpdater.openApp(c, 201, "wird"));
        }

        v.setOnClickPendingIntent(R.id.wird_gear, WidgetUpdater.openConfig(c, id, 151));
        v.setFloat(R.id.wird_root, "setAlpha", WidgetData.opacity(c, id) / 100f);

        m.updateAppWidget(id, v);
    }

    /* the shrunk forms: a small square holding one mark, or a strip with the wordmark beside the count */
    private static void renderSmall(Context c, AppWidgetManager m, int id, int total, int done, int w) {
        boolean square = w < 100;
        RemoteViews v = new RemoteViews(c.getPackageName(),
            square ? R.layout.widget_wird_square : R.layout.widget_wird_small);
        if (square) {
            /* nothing but the mark: a check when everything is ticked, else how many are still missing */
            int missing = total - done;
            if (missing < 0) missing = 0;
            v.setTextViewText(R.id.wird_small_count,
                missing == 0 ? "\u2713" : String.valueOf(missing));
        } else {
            v.setTextViewText(R.id.wird_small_count, done + " \u0645\u0646 " + total);
        }
        /* the slider thins the glass instead of fading the text */
        int op = WidgetData.opacity(c, id);
        int bg = op >= 85 ? R.drawable.w_glass_100
            : (op >= 60 ? R.drawable.w_glass_70
            : (op >= 35 ? R.drawable.w_glass_45 : R.drawable.w_glass_20));
        v.setInt(R.id.wird_root, "setBackgroundResource", bg);
        v.setOnClickPendingIntent(R.id.wird_root, WidgetUpdater.openApp(c, 221, "wird"));
        m.updateAppWidget(id, v);
    }

    private static PendingIntent tickIntent(Context c, String itemId, int req) {
        Intent i = new Intent(c, WirdWidgetProvider.class);
        i.setAction(ACTION_TICK);
        i.putExtra(EXTRA_ID, itemId);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (android.os.Build.VERSION.SDK_INT >= 23) flags |= PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getBroadcast(c, req, i, flags);
    }

    /* how many checks fit: about 34dp a row under the header */
    private static int visibleRows(AppWidgetManager m, int id) {
        int h = 150;
        try {
            Bundle o = m.getAppWidgetOptions(id);
            h = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 150);
        } catch (Exception e) {
            /* default */
        }
        int rows = (h - 44) / 26;
        if (rows < 1) rows = 1;
        if (rows > ROW.length) rows = ROW.length;
        return rows;
    }

    static int[] ids(Context c) {
        return AppWidgetManager.getInstance(c)
            .getAppWidgetIds(new ComponentName(c, WirdWidgetProvider.class));
    }
}
