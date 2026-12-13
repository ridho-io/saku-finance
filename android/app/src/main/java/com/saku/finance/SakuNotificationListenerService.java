package com.saku.finance;

import android.app.Notification;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

public class SakuNotificationListenerService extends NotificationListenerService {
    public static final String PREFS_NAME = "saku_native_notif_prefs";
    public static final String KEY_ENABLED = "capture_enabled";
    public static final String KEY_SELECTED_APPS = "selected_apps";
    public static final String KEY_QUEUE = "pending_queue";
    private static final int MAX_QUEUE_ITEMS = 30;

    private static final Map<String, String> PACKAGE_TO_APP_ID = new HashMap<>();

    static {
        PACKAGE_TO_APP_ID.put("com.bca.mybca.omni.android", "mybca");
        PACKAGE_TO_APP_ID.put("com.bca", "mybca");
        PACKAGE_TO_APP_ID.put("id.bmri.livin", "livin");
        PACKAGE_TO_APP_ID.put("id.co.bri.brimo", "brimo");
        PACKAGE_TO_APP_ID.put("src.com.bni", "wondr");
        PACKAGE_TO_APP_ID.put("id.co.bni.wondr", "wondr");
        PACKAGE_TO_APP_ID.put("com.gojek.app", "gopay");
        PACKAGE_TO_APP_ID.put("com.gopay.app", "gopay");
        PACKAGE_TO_APP_ID.put("ovo.id", "ovo");
        PACKAGE_TO_APP_ID.put("id.dana", "dana");
        PACKAGE_TO_APP_ID.put("com.shopee.id", "shopeepay");
        PACKAGE_TO_APP_ID.put("id.co.bankbkemobile.digitalbank", "seabank");
        PACKAGE_TO_APP_ID.put("com.bcadigital.blu", "blu");
        PACKAGE_TO_APP_ID.put("com.jago.digitalBanking", "jago");
    }

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        if (sbn == null || sbn.getNotification() == null) return;

        String packageName = sbn.getPackageName();
        String appId = PACKAGE_TO_APP_ID.get(packageName);
        if (appId == null) return;

        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        if (!prefs.getBoolean(KEY_ENABLED, false)) return;

        Set<String> allowed = parseSelectedApps(prefs.getString(KEY_SELECTED_APPS, ""));
        if (!allowed.isEmpty() && !allowed.contains(appId)) return;

        Bundle extras = sbn.getNotification().extras;
        if (extras == null) return;

        CharSequence titleSeq = extras.getCharSequence(Notification.EXTRA_TITLE);
        CharSequence textSeq = extras.getCharSequence(Notification.EXTRA_TEXT);
        CharSequence bigSeq = extras.getCharSequence(Notification.EXTRA_BIG_TEXT);

        String title = titleSeq != null ? titleSeq.toString().trim() : "";
        String body = bigSeq != null && bigSeq.length() > 0
            ? bigSeq.toString().trim()
            : (textSeq != null ? textSeq.toString().trim() : "");

        String combined = (title + " " + body).trim();
        if (combined.isEmpty() || shouldIgnoreContent(combined)) return;

        enqueueNotification(prefs, appId, packageName, combined, sbn.getPostTime());
    }

    private Set<String> parseSelectedApps(String raw) {
        Set<String> set = new HashSet<>();
        if (raw == null || raw.trim().isEmpty()) return set;
        for (String part : raw.split(",")) {
            String trimmed = part.trim();
            if (!trimmed.isEmpty()) set.add(trimmed);
        }
        return set;
    }

    private boolean shouldIgnoreContent(String text) {
        String lower = text.toLowerCase(Locale.ROOT);
        if (
            lower.contains("otp") ||
            lower.contains("kode verifikasi") ||
            lower.contains("verification code") ||
            lower.contains("pin ") ||
            lower.contains("promo") ||
            lower.contains("cashback hingga") ||
            lower.contains("gagal") ||
            lower.contains("dibatalkan")
        ) {
            return true;
        }
        return !(lower.contains("rp") || lower.contains("idr"));
    }

    private synchronized void enqueueNotification(
        SharedPreferences prefs,
        String appId,
        String packageName,
        String text,
        long postTime
    ) {
        try {
            JSONArray existing = new JSONArray(prefs.getString(KEY_QUEUE, "[]"));
            if (existing.length() > 0) {
                JSONObject last = existing.optJSONObject(0);
                if (
                    last != null &&
                    appId.equals(last.optString("appId")) &&
                    text.equals(last.optString("text")) &&
                    Math.abs(postTime - last.optLong("postTime")) < 15000L
                ) {
                    return;
                }
            }

            JSONObject entry = new JSONObject();
            entry.put("id", "nat-" + postTime);
            entry.put("appId", appId);
            entry.put("packageName", packageName);
            entry.put("text", text);
            entry.put("postTime", postTime);

            JSONArray next = new JSONArray();
            next.put(entry);
            for (int i = 0; i < existing.length() && next.length() < MAX_QUEUE_ITEMS; i++) {
                next.put(existing.get(i));
            }

            prefs.edit().putString(KEY_QUEUE, next.toString()).apply();
            SakuNotifCapturePlugin.notifyLiveCapture(entry);
        } catch (Exception ignored) {
            // Keep service resilient
        }
    }
}
