package com.saku.finance;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.provider.Settings;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.lang.ref.WeakReference;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

@CapacitorPlugin(name = "SakuNotifCapture")
public class SakuNotifCapturePlugin extends Plugin {
    private static WeakReference<SakuNotifCapturePlugin> activeRef = new WeakReference<>(null);

    @Override
    public void load() {
        super.load();
        activeRef = new WeakReference<>(this);
    }

    @Override
    protected void handleOnDestroy() {
        SakuNotifCapturePlugin curr = activeRef.get();
        if (curr == this) {
            activeRef.clear();
        }
        super.handleOnDestroy();
    }

    public static void notifyLiveCapture(JSONObject entry) {
        SakuNotifCapturePlugin plugin = activeRef.get();
        if (plugin == null || entry == null) return;
        try {
            JSObject payload = JSObject.fromJSONObject(entry);
            Activity activity = plugin.getActivity();
            if (activity != null) {
                activity.runOnUiThread(() -> plugin.notifyListeners("notificationCaptured", payload));
            } else {
                plugin.notifyListeners("notificationCaptured", payload);
            }
        } catch (Exception ignored) {
            // Safe ignore
        }
    }

    @PluginMethod
    public void getPermissionStatus(PluginCall call) {
        Set<String> enabledPackages = NotificationManagerCompat.getEnabledListenerPackages(getContext());
        boolean granted = enabledPackages != null && enabledPackages.contains(getContext().getPackageName());
        SharedPreferences prefs = getContext().getSharedPreferences(
            SakuNotificationListenerService.PREFS_NAME,
            Context.MODE_PRIVATE
        );

        JSObject res = new JSObject();
        res.put("granted", granted);
        res.put("enabled", prefs.getBoolean(SakuNotificationListenerService.KEY_ENABLED, false));
        call.resolve(res);
    }

    @PluginMethod
    public void openListenerSettings(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity unavailable");
            return;
        }
        Intent intent = new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        activity.startActivity(intent);
        call.resolve();
    }

    @PluginMethod
    public void setConfig(PluginCall call) {
        Boolean enabled = call.getBoolean("enabled", false);
        JSArray selectedApps = call.getArray("selectedAppIds");

        StringBuilder joined = new StringBuilder();
        if (selectedApps != null) {
            for (int i = 0; i < selectedApps.length(); i++) {
                String id = selectedApps.optString(i, "").trim();
                if (!id.isEmpty()) {
                    if (joined.length() > 0) joined.append(",");
                    joined.append(id);
                }
            }
        }

        SharedPreferences prefs = getContext().getSharedPreferences(
            SakuNotificationListenerService.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        prefs
            .edit()
            .putBoolean(SakuNotificationListenerService.KEY_ENABLED, Boolean.TRUE.equals(enabled))
            .putString(SakuNotificationListenerService.KEY_SELECTED_APPS, joined.toString())
            .apply();

        JSObject res = new JSObject();
        res.put("saved", true);
        call.resolve(res);
    }

    @PluginMethod
    public void consumePendingNotifications(PluginCall call) {
        SharedPreferences prefs = getContext().getSharedPreferences(
            SakuNotificationListenerService.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        String raw = prefs.getString(SakuNotificationListenerService.KEY_QUEUE, "[]");
        prefs.edit().putString(SakuNotificationListenerService.KEY_QUEUE, "[]").apply();

        JSArray items = new JSArray();
        try {
            JSONArray arr = new JSONArray(raw);
            for (int i = 0; i < arr.length(); i++) {
                JSONObject obj = arr.optJSONObject(i);
                if (obj != null) {
                    items.put(JSObject.fromJSONObject(obj));
                }
            }
        } catch (Exception ignored) {
            // Return empty array on parse failure
        }

        JSObject res = new JSObject();
        res.put("items", items);
        call.resolve(res);
    }
}
