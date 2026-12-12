package com.brollossy.lifedesk;

import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.SeekBar;
import android.widget.TextView;

/* Per-widget settings: how solid the card looks on the home screen. */
public class WidgetConfigActivity extends Activity {

    static final String EXTRA_RECONFIG = "reconfig";

    private int widgetId = AppWidgetManager.INVALID_APPWIDGET_ID;
    private boolean reconfig = false;
    private TextView value;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);

        Bundle extras = getIntent().getExtras();
        if (extras != null) widgetId = extras.getInt(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID);
        reconfig = getIntent().getBooleanExtra(EXTRA_RECONFIG, false);

        /* backing out while adding the widget means it is not placed */
        if (!reconfig) {
            Intent cancel = new Intent();
            cancel.putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widgetId);
            setResult(RESULT_CANCELED, cancel);
        }

        int pad = dp(20);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(pad, pad, pad, pad);
        root.setBackgroundColor(Color.parseColor("#FFF7F4F0"));

        TextView title = new TextView(this);
        title.setText("Widget opacity");
        title.setTextSize(18);
        title.setTextColor(Color.parseColor("#FF1B1917"));
        root.addView(title);

        TextView sub = new TextView(this);
        sub.setText("How solid this widget looks on your home screen.");
        sub.setTextSize(12);
        sub.setTextColor(Color.parseColor("#FF6B6662"));
        LinearLayout.LayoutParams subLp = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        subLp.topMargin = dp(4);
        root.addView(sub, subLp);

        value = new TextView(this);
        value.setTextSize(26);
        value.setTextColor(Color.parseColor("#FF1B1917"));
        value.setGravity(Gravity.START);
        LinearLayout.LayoutParams valLp = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        valLp.topMargin = dp(16);
        root.addView(value, valLp);

        SeekBar bar = new SeekBar(this);
        bar.setMax(80);                                   /* 20% .. 100% */
        bar.setProgress(Math.max(0, Math.min(80, WidgetData.opacity(this, widgetId) - 20)));
        LinearLayout.LayoutParams barLp = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        barLp.topMargin = dp(8);
        root.addView(bar, barLp);

        final TextView pct = value;
        final Runnable show = () -> pct.setText((bar.getProgress() + 20) + "%");
        show.run();
        bar.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            public void onProgressChanged(SeekBar s, int p, boolean fromUser) { show.run(); }
            public void onStartTrackingTouch(SeekBar s) { }
            public void onStopTrackingTouch(SeekBar s) { }
        });

        Button save = new Button(this);
        save.setText("Save");
        save.setAllCaps(false);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.parseColor("#FF1B1917"));
        bg.setCornerRadius(dp(14));
        save.setBackground(bg);
        save.setTextColor(Color.WHITE);
        LinearLayout.LayoutParams saveLp = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, dp(48));
        saveLp.topMargin = dp(20);
        save.setOnClickListener((View v) -> {
            WidgetData.setOpacity(this, widgetId, bar.getProgress() + 20);
            WidgetUpdater.refreshAll(this);
            Intent ok = new Intent();
            ok.putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widgetId);
            setResult(RESULT_OK, ok);
            finish();
        });
        root.addView(save, saveLp);

        Button cancel = new Button(this);
        cancel.setText("Cancel");
        cancel.setAllCaps(false);
        cancel.setBackgroundColor(Color.TRANSPARENT);
        cancel.setTextColor(Color.parseColor("#FF6B6662"));
        cancel.setOnClickListener((View v) -> finish());
        LinearLayout.LayoutParams cancelLp = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, dp(44));
        root.addView(cancel, cancelLp);

        setContentView(root);
    }

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }
}
