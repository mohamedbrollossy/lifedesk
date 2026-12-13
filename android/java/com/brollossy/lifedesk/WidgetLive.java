package com.brollossy.lifedesk;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Collections;
import java.util.Comparator;
import java.util.Date;
import java.util.Locale;

/* The widgets' numbers, worked out on the device from the app's saved snapshot.
   Anything that depends on the day is recalculated here, so a new day shows the
   new day even when the app has not been opened since the last one. */
final class WidgetLive {

    private WidgetLive() { }

    static String ymd(long t) {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date(t));
    }

    static String timeLabel(long at) {
        return new SimpleDateFormat("h:mm a", Locale.US).format(new Date(at));
    }

    static String shortDate(long at) {
        return new SimpleDateFormat("d MMM yyyy", Locale.US).format(new Date(at));
    }

    /* the date line the Today widget carries: "SAT, DEC 13" */
    static String dateLabel(long now) {
        return new SimpleDateFormat("EEE, MMM d", Locale.US).format(new Date(now)).toUpperCase(Locale.US);
    }

    /* the same period keys the app uses: the day, the week from Monday, the month, the year */
    static String periodKey(String period, long now) {
        Calendar c = Calendar.getInstance();
        c.setTimeInMillis(now);
        if ("weekly".equals(period)) {
            c.set(Calendar.HOUR_OF_DAY, 0);
            c.set(Calendar.MINUTE, 0);
            c.set(Calendar.SECOND, 0);
            c.set(Calendar.MILLISECOND, 0);
            int back = (c.get(Calendar.DAY_OF_WEEK) + 5) % 7;
            c.add(Calendar.DAY_OF_MONTH, -back);
            return "w" + ymd(c.getTimeInMillis());
        }
        if ("monthly".equals(period)) return "m" + c.get(Calendar.YEAR) + "-" + (c.get(Calendar.MONTH) + 1);
        if ("yearly".equals(period)) return "y" + c.get(Calendar.YEAR);
        return ymd(now);
    }

    static boolean wirdDone(JSONObject item, long now) {
        if (item == null) return false;
        JSONArray keys = item.optJSONArray("doneKeys");
        if (keys == null) return item.optBoolean("done", false);
        String key = periodKey(item.optString("period", "daily"), now);
        for (int i = 0; i < keys.length(); i++) if (key.equals(keys.optString(i, ""))) return true;
        return false;
    }

    static int wirdTotal(JSONObject d) {
        JSONArray items = d.optJSONArray("wird");
        if (items != null) return items.length();
        return d.optInt("wirdTotal", 0);
    }

    static int wirdDoneCount(JSONObject d, long now) {
        JSONArray items = d.optJSONArray("wird");
        if (items == null) return d.optInt("wirdDone", 0);
        int n = 0;
        for (int i = 0; i < items.length(); i++) if (wirdDone(items.optJSONObject(i), now)) n++;
        return n;
    }

    /* reminders still ahead, or up to an hour past like the app counts them, soonest first.
       null when the snapshot is older than the reminder list, so the caller keeps what it has. */
    static JSONArray dueReminders(JSONObject d, long now) {
        JSONArray list = d.optJSONArray("remList");
        if (list == null) return null;
        ArrayList<JSONObject> keep = new ArrayList<JSONObject>();
        for (int i = 0; i < list.length(); i++) {
            JSONObject r = list.optJSONObject(i);
            if (r == null) continue;
            if (r.optLong("at", 0L) > now - 3600000L) keep.add(r);
        }
        Collections.sort(keep, new Comparator<JSONObject>() {
            public int compare(JSONObject a, JSONObject b) {
                long x = a.optLong("at", 0L), y = b.optLong("at", 0L);
                return x < y ? -1 : (x > y ? 1 : 0);
            }
        });
        JSONArray out = new JSONArray();
        for (int i = 0; i < keep.size(); i++) out.put(keep.get(i));
        return out;
    }

    static int habitsDone(JSONObject d, long now) {
        JSONArray habits = d.optJSONArray("habitDays");
        if (habits == null) return d.optInt("habitsDone", 0);
        String today = ymd(now);
        int n = 0;
        for (int i = 0; i < habits.length(); i++) {
            JSONArray days = habits.optJSONArray(i);
            if (days == null) continue;
            for (int j = 0; j < days.length(); j++) {
                if (today.equals(days.optString(j, ""))) { n++; break; }
            }
        }
        return n;
    }

    static int eventsToday(JSONObject d, long now) {
        JSONArray dates = d.optJSONArray("eventDates");
        if (dates == null) return d.optInt("events", 0);
        String today = ymd(now);
        int n = 0;
        for (int i = 0; i < dates.length(); i++) if (today.equals(dates.optString(i, ""))) n++;
        return n;
    }
}
