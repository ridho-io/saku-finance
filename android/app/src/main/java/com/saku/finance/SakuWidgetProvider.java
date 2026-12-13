package com.saku.finance;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.net.Uri;
import android.widget.RemoteViews;

public class SakuWidgetProvider extends AppWidgetProvider {
    public static final String PREFS_NAME = "saku_native_widget_prefs";
    public static final String KEY_BALANCE = "balance_formatted";
    public static final String KEY_EXPENSE = "expense_formatted";
    public static final String KEY_BUDGET = "budget_label";
    public static final String KEY_STREAK = "streak_days";
    public static final String KEY_HIDDEN = "is_hidden";
    public static final String KEY_THEME = "widget_theme";

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            updateWidgetView(context, appWidgetManager, appWidgetId);
        }
    }

    public static void refreshAllWidgets(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        if (manager == null) return;
        ComponentName provider = new ComponentName(context, SakuWidgetProvider.class);
        int[] ids = manager.getAppWidgetIds(provider);
        if (ids == null || ids.length == 0) return;
        for (int id : ids) {
            updateWidgetView(context, manager, id);
        }
    }

    private static void updateWidgetView(
        Context context,
        AppWidgetManager appWidgetManager,
        int appWidgetId
    ) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        boolean isHidden = prefs.getBoolean(KEY_HIDDEN, false);
        boolean isLight = "light".equals(prefs.getString(KEY_THEME, "dark"));

        String balanceText = isHidden ? "Rp ••••••" : prefs.getString(KEY_BALANCE, "Rp 0");
        String expenseText = isHidden
            ? "Keluar: Rp ••••••"
            : prefs.getString(KEY_EXPENSE, "Keluar: Rp 0");
        String budgetText = prefs.getString(KEY_BUDGET, "Buka Saku untuk sinkron");
        int streakDays = Math.max(1, prefs.getInt(KEY_STREAK, 1));

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.saku_widget_summary);

        views.setInt(
            R.id.saku_widget_root,
            "setBackgroundResource",
            isLight ? R.drawable.saku_widget_bg_light : R.drawable.saku_widget_bg_dark
        );
        views.setTextColor(
            R.id.saku_widget_brand,
            Color.parseColor(isLight ? "#4D6B00" : "#D2FC2B")
        );
        views.setTextColor(
            R.id.saku_widget_balance,
            Color.parseColor(isLight ? "#0E1109" : "#FFFFFF")
        );
        views.setTextColor(
            R.id.saku_widget_streak,
            Color.parseColor(isLight ? "#52584A" : "#B6BFAA")
        );
        views.setTextColor(
            R.id.saku_widget_expense,
            Color.parseColor(isLight ? "#4B5242" : "#B6BFAA")
        );
        views.setTextColor(
            R.id.saku_widget_budget,
            Color.parseColor(isLight ? "#6D7465" : "#94A088")
        );

        views.setTextViewText(R.id.saku_widget_balance, balanceText);
        views.setTextViewText(R.id.saku_widget_expense, expenseText);
        views.setTextViewText(R.id.saku_widget_budget, budgetText);
        views.setTextViewText(R.id.saku_widget_streak, streakDays + " hari");

        Intent openAppIntent = new Intent(context, MainActivity.class);
        openAppIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent openAppPending = PendingIntent.getActivity(
            context,
            2001,
            openAppIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.saku_widget_root, openAppPending);

        Intent quickAddIntent = new Intent(
            Intent.ACTION_VIEW,
            Uri.parse("saku://add"),
            context,
            MainActivity.class
        );
        quickAddIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent quickAddPending = PendingIntent.getActivity(
            context,
            2002,
            quickAddIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.saku_widget_add_btn, quickAddPending);

        appWidgetManager.updateAppWidget(appWidgetId, views);
    }
}
