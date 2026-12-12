package com.brollossy.lifedesk;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;

/* Shared storage between the WebView app and the home-screen widgets. */
final class WidgetData {

    private static final String PREFS = "lifedesk_widgets";
    private static final String KEY_PENDING = "pending";
    private static final String KEY_OPACITY = "opacity_";

    private WidgetData() { }

    static File file(Context c) {
        return new File(c.getFilesDir(), "widget.json");
    }

    static String read(Context c) {
        File f = file(c);
        if (!f.exists()) return "";
        try {
            FileInputStream in = new FileInputStream(f);
            byte[] b = new byte[(int) f.length()];
            int off = 0;
            while (off < b.length) {
                int r = in.read(b, off, b.length - off);
                if (r < 0) break;
                off += r;
            }
            in.close();
            return new String(b, 0, off, StandardCharsets.UTF_8);
        } catch (Exception e) {
            return "";
        }
    }

    static JSONObject readJson(Context c) {
        try {
            String raw = read(c);
            if (raw == null || raw.length() == 0) return new JSONObject();
            return new JSONObject(raw);
        } catch (Exception e) {
            return new JSONObject();
        }
    }

    static void write(Context c, String json) {
        File target = file(c);
        File tmp = new File(target.getParentFile(), target.getName() + ".tmp");
        try {
            FileOutputStream out = new FileOutputStream(tmp);
            out.write(json.getBytes(StandardCharsets.UTF_8));
            out.getFD().sync();
            out.close();
            if (!tmp.renameTo(target)) {
                target.delete();
                tmp.renameTo(target);
            }
        } catch (Exception e) {
            /* nothing useful to do from a widget */
        }
    }

    /* how solid this widget draws: 20..100, default 100 */
    static int opacity(Context c, int widgetId) {
        int v = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getInt(KEY_OPACITY + widgetId, 100);
        if (v < 20) v = 20;
        if (v > 100) v = 100;
        return v;
    }

    static void setOpacity(Context c, int widgetId, int value) {
        if (value < 20) value = 20;
        if (value > 100) value = 100;
        c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            .putInt(KEY_OPACITY + widgetId, value).apply();
    }

    /* Actions a widget took while the app was closed, applied the next time it opens. */
    static synchronized void enqueue(Context c, JSONObject action) {
        SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        try {
            JSONArray list = new JSONArray(p.getString(KEY_PENDING, "[]"));
            list.put(action);
            p.edit().putString(KEY_PENDING, list.toString()).apply();
        } catch (Exception e) {
            p.edit().putString(KEY_PENDING, new JSONArray().put(action).toString()).apply();
        }
    }

    static synchronized String takePending(Context c) {
        SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String raw = p.getString(KEY_PENDING, "[]");
        p.edit().putString(KEY_PENDING, "[]").apply();
        return raw == null ? "[]" : raw;
    }
}
