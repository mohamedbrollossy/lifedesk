package com.brollossy.lifedesk;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.HashSet;
import java.util.Set;

/** Schedules one alarm per reminder and keeps the list in preferences so a reboot can restore it. */
public final class ReminderScheduler {

    private static final String PREFS = "lifedesk_reminders";
    private static final String KEY_LIST = "list";
    private static final String KEY_IDS = "ids";

    private ReminderScheduler() { }

    static PendingIntent pendingFor(Context ctx, String id, String title, String repeat) {
        Intent i = new Intent(ctx, ReminderReceiver.class);
        i.setAction("com.brollossy.lifedesk.REMIND");
        i.putExtra("id", id);
        i.putExtra("title", title);
        i.putExtra("repeat", repeat);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= 23) flags |= PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getBroadcast(ctx, id.hashCode(), i, flags);
    }

    static void sync(Context ctx, String json) {
        try {
            SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return;

            Set<String> previous = sp.getStringSet(KEY_IDS, new HashSet<String>());
            for (String id : previous) {
                PendingIntent old = pendingFor(ctx, id, "", "none");
                if (old != null) am.cancel(old);
            }

            JSONArray arr = new JSONArray(json == null ? "[]" : json);
            Set<String> now = new HashSet<String>();
            for (int i = 0; i < arr.length(); i++) {
                JSONObject o = arr.optJSONObject(i);
                if (o == null) continue;
                String id = o.optString("id", "");
                long at = o.optLong("at", 0L);
                if (id.isEmpty() || at <= System.currentTimeMillis()) continue;
                now.add(id);
                PendingIntent pi = pendingFor(ctx, id, o.optString("title", "Reminder"), o.optString("repeat", "none"));
                if (Build.VERSION.SDK_INT >= 23) {
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
                } else {
                    am.set(AlarmManager.RTC_WAKEUP, at, pi);
                }
            }
            sp.edit().putString(KEY_LIST, json == null ? "[]" : json).putStringSet(KEY_IDS, now).apply();
        } catch (Exception e) {
            Log.e("LifeDesk", "schedule failed", e);
        }
    }

    static void restore(Context ctx) {
        SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        sync(ctx, sp.getString(KEY_LIST, "[]"));
    }
}
