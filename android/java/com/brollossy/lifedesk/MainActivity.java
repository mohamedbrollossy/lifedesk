package com.brollossy.lifedesk;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Log;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

public class MainActivity extends Activity {

    private static final String TAG = "LifeDesk";
    private static final int REQ_OPEN = 42;
    private static final int REQ_NOTIFY = 43;

    static final String EXTRA_QUICK_ADD = "quick_add";
    static final String EXTRA_OPEN_SUB = "open_sub";

    private WebView web;
    private boolean backHandled = false;
    private String pendingAuth = null;
    private String pendingQuick = null;
    private String pendingSub = null;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);

        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setTextZoom(100);
        s.setMediaPlaybackRequiresUserGesture(true);
        web.setBackgroundColor(0xFFF6F3F1);
        web.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        web.setWebViewClient(new WebViewClient());
        web.addJavascriptInterface(new Bridge(), "Android");
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
        handleAuthIntent(getIntent());
        handleQuickIntent(getIntent());
        handleSubIntent(getIntent());
    }

    /* Google sign-in finishes in the system browser and comes back here. */
    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleAuthIntent(intent);
        handleQuickIntent(intent);
        handleSubIntent(intent);
    }

    /* a widget asked for a specific tab (the «وِرد» widget opens «وِرد») */
    private void handleSubIntent(Intent intent) {
        if (intent == null) return;
        String sub = intent.getStringExtra(EXTRA_OPEN_SUB);
        if (sub == null || sub.length() == 0) return;
        intent.removeExtra(EXTRA_OPEN_SUB);
        pendingSub = sub;
        for (int i = 1; i <= 16; i++) {
            final int delay = 250 * i;
            runOnUiThread(() -> web.postDelayed(() -> {
                if (pendingSub == null) return;
                web.evaluateJavascript("(window.__openSub ? (window.__openSub("
                    + JSONObject.quote(pendingSub) + "), true) : false)", value -> {
                        if ("true".equals(value)) pendingSub = null;
                    });
            }, delay));
        }
    }

    /* a widget button asked for a specific add form */
    private void handleQuickIntent(Intent intent) {
        if (intent == null) return;
        String coll = intent.getStringExtra(EXTRA_QUICK_ADD);
        if (coll == null || coll.length() == 0) return;
        intent.removeExtra(EXTRA_QUICK_ADD);
        pendingQuick = coll;
        for (int i = 1; i <= 16; i++) {
            final int delay = 250 * i;
            runOnUiThread(() -> web.postDelayed(() -> {
                if (pendingQuick == null) return;
                web.evaluateJavascript("(window.__quickAdd ? (window.__quickAdd(" + JSONObject.quote(pendingQuick)
                    + "), true) : false)", value -> {
                        if ("true".equals(value)) pendingQuick = null;
                    });
            }, delay));
        }
    }

    /* checks ticked on the home-screen widget while the app was closed */
    @Override
    protected void onResume() {
        super.onResume();
        /* the widgets keep themselves current from here on, app open or closed */
        WidgetRefresh.arm(this);
        if (web == null) return;
        web.postDelayed(() -> web.evaluateJavascript(
            "(window.__checkWidgetActions && window.__checkWidgetActions(), true)", null), 600);
    }

    private void handleAuthIntent(Intent intent) {
        if (intent == null || intent.getData() == null) return;
        Uri data = intent.getData();
        if (!"com.brollossy.lifedesk".equals(data.getScheme())) return;
        final String full = data.toString();
        pendingAuth = full;
        /* the page may still be loading, so keep trying until the app takes it */
        for (int i = 1; i <= 12; i++) {
            final int delay = 250 * i;
            runOnUiThread(() -> web.postDelayed(() -> {
                if (pendingAuth == null) return;
                web.evaluateJavascript("window.__oauthReturn && window.__oauthReturn(" + JSONObject.quote(full) + ")", null);
            }, delay));
        }
    }

    /* back: a sheet closes, a section goes home, and only home asks before closing */
    @Override
    public void onBackPressed() {
        if (web == null) { finish(); return; }
        web.evaluateJavascript("(window.__handleBack ? window.__handleBack() : false)", value -> {
            if ("true".equals(value)) return;
            askToClose();
        });
    }

    private void askToClose() {
        runOnUiThread(() -> {
            if (isFinishing() || isDestroyed()) return;
            new AlertDialog.Builder(MainActivity.this)
                .setTitle("Close Life Desk?")
                .setMessage("Your work is saved. Close the app?")
                .setPositiveButton("Yes, close", (d, w) -> finish())
                .setNegativeButton("No", (d, w) -> d.dismiss())
                .show();
        });
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req != REQ_OPEN || res != RESULT_OK || data == null || data.getData() == null) return;
        try {
            InputStream in = getContentResolver().openInputStream(data.getData());
            ByteArrayOutputStream buf = new ByteArrayOutputStream();
            byte[] chunk = new byte[8192];
            int n;
            while ((n = in.read(chunk)) > 0) buf.write(chunk, 0, n);
            in.close();
            String text = new String(buf.toByteArray(), StandardCharsets.UTF_8);
            String js = "window.__importBackup && window.__importBackup(" + JSONObject.quote(text) + ")";
            runOnUiThread(() -> web.evaluateJavascript(js, null));
        } catch (Exception e) {
            Log.e(TAG, "import failed", e);
            say("Could not read that file");
        }
    }

    @Override
    public void onRequestPermissionsResult(int req, String[] perms, int[] results) {
        super.onRequestPermissionsResult(req, perms, results);
        if (req == REQ_NOTIFY && results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) {
            say("Reminders can notify you now");
        }
    }

    private void openExternal(final String url) {
        runOnUiThread(() -> {
            try {
                Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(i);
            } catch (Exception e) {
                Log.e(TAG, "could not open browser", e);
                say("No browser found for sign-in");
            }
        });
    }

    private void say(final String msg) {
        runOnUiThread(() -> Toast.makeText(MainActivity.this, msg, Toast.LENGTH_LONG).show());
    }

    private File dataFile() {
        return new File(getFilesDir(), "lifedesk.json");
    }

    private File authFile() {
        return new File(getFilesDir(), "auth.json");
    }

    private String readFile(File f) {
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
            Log.e(TAG, "read failed", e);
            return "";
        }
    }

    private void writeFile(File target, String json) {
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
            Log.e(TAG, "write failed", e);
        }
    }

    private class Bridge {

        @JavascriptInterface
        public String readData() {
            return readFile(dataFile());
        }

        @JavascriptInterface
        public void writeData(String json) {
            writeFile(dataFile(), json);
        }

        @JavascriptInterface
        public void clearPendingAuth() {
            pendingAuth = null;
        }

        @JavascriptInterface
        public String takePendingSub() {
            String p = pendingSub;
            pendingSub = null;
            return p == null ? "" : p;
        }

        @JavascriptInterface
        public String takePendingAuth() {
            String p = pendingAuth;
            pendingAuth = null;
            return p == null ? "" : p;
        }

        @JavascriptInterface
        public void openUrl(String url) {
            openExternal(url);
        }

        @JavascriptInterface
        public String readAuth() {
            return readFile(authFile());
        }

        @JavascriptInterface
        public void writeAuth(String json) {
            writeFile(authFile(), json);
        }

        @JavascriptInterface
        public void clearAuth() {
            File f = authFile();
            if (f.exists()) f.delete();
        }

        @JavascriptInterface
        public void setBackHandled(boolean on) {
            backHandled = on;
        }

        @JavascriptInterface
        public void copyToClipboard(String text) {
            ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
            cm.setPrimaryClip(ClipData.newPlainText("Life Desk backup", text));
            say("Copied to the clipboard");
        }

        @JavascriptInterface
        public void saveBackup(String json, String name) {
            String where = null;
            try {
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.Downloads.DISPLAY_NAME, name);
                    v.put(MediaStore.Downloads.MIME_TYPE, "application/json");
                    v.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                    Uri uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                    if (uri != null) {
                        OutputStream out = getContentResolver().openOutputStream(uri);
                        out.write(json.getBytes(StandardCharsets.UTF_8));
                        out.close();
                        where = "Downloads/" + name;
                    }
                } else {
                    File dir = getExternalFilesDir(null);
                    File f = new File(dir, name);
                    FileOutputStream out = new FileOutputStream(f);
                    out.write(json.getBytes(StandardCharsets.UTF_8));
                    out.close();
                    where = f.getAbsolutePath();
                }
            } catch (Exception e) {
                Log.e(TAG, "backup failed", e);
            }
            final String path = where;
            runOnUiThread(() -> {
                if (path == null) {
                    web.evaluateJavascript("window.__backupFailed && window.__backupFailed('storage')", null);
                } else {
                    web.evaluateJavascript("window.__backupSaved && window.__backupSaved(" + JSONObject.quote(path) + ")", null);
                }
            });
        }

        @JavascriptInterface
        public void pickBackup() {
            Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
            i.addCategory(Intent.CATEGORY_OPENABLE);
            i.setType("*/*");
            startActivityForResult(i, REQ_OPEN);
        }

        @JavascriptInterface
        public void scheduleReminders(String json) {
            ReminderScheduler.sync(MainActivity.this, json);
        }

        @JavascriptInterface
        public void pushWidgetData(String json) {
            WidgetData.write(MainActivity.this, json == null ? "{}" : json);
            runOnUiThread(() -> WidgetUpdater.refreshAll(MainActivity.this));
        }

        @JavascriptInterface
        public String takeWidgetActions() {
            return WidgetData.takePending(MainActivity.this);
        }

        @JavascriptInterface
        public void requestNotificationPermission() {
            if (Build.VERSION.SDK_INT >= 33) {
                if (checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED) {
                    requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, REQ_NOTIFY);
                }
            }
        }
    }
}
