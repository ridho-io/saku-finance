package com.saku.finance;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "SakuWidget")
public class SakuWidgetPlugin extends Plugin {
    @PluginMethod
    public void updateSummary(PluginCall call) {
        Context ctx = getContext();
        SharedPreferences prefs = ctx.getSharedPreferences(
            SakuWidgetProvider.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        SharedPreferences.Editor editor = prefs.edit();
        editor.putString(
            SakuWidgetProvider.KEY_BALANCE,
            call.getString("totalBalanceFormatted", "Rp 0")
        );
        editor.putString(
            SakuWidgetProvider.KEY_EXPENSE,
            call.getString("expenseFormatted", "Keluar: Rp 0")
        );
        editor.putString(
            SakuWidgetProvider.KEY_BUDGET,
            call.getString("budgetLabel", "Anggaran aman")
        );
        Integer streak = call.getInt("streakDays", 1);
        editor.putInt(SakuWidgetProvider.KEY_STREAK, streak != null ? streak : 1);
        Boolean hidden = call.getBoolean("isHidden", false);
        editor.putBoolean(SakuWidgetProvider.KEY_HIDDEN, Boolean.TRUE.equals(hidden));
        editor.putString(
            SakuWidgetProvider.KEY_THEME,
            call.getString("widgetTheme", "dark")
        );
        editor.apply();

        SakuWidgetProvider.refreshAllWidgets(ctx);

        JSObject res = new JSObject();
        res.put("updated", true);
        call.resolve(res);
    }

    @PluginMethod
    public void requestPinWidget(PluginCall call) {
        Context ctx = getContext();
        JSObject res = new JSObject();

        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            res.put("supported", false);
            res.put("requested", false);
            call.resolve(res);
            return;
        }

        AppWidgetManager manager = AppWidgetManager.getInstance(ctx);
        if (manager == null || !manager.isRequestPinAppWidgetSupported()) {
            res.put("supported", false);
            res.put("requested", false);
            call.resolve(res);
            return;
        }

        ComponentName provider = new ComponentName(ctx, SakuWidgetProvider.class);
        boolean requested = manager.requestPinAppWidget(provider, null, null);
        res.put("supported", true);
        res.put("requested", requested);
        call.resolve(res);
    }
}
