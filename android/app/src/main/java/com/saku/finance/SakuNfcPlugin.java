package com.saku.finance;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.nfc.NfcAdapter;
import android.nfc.Tag;
import android.nfc.tech.IsoDep;
import android.os.Build;
import android.provider.Settings;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;

@CapacitorPlugin(name = "SakuNfc")
public class SakuNfcPlugin extends Plugin {
    private boolean scanActive = false;

    @PluginMethod
    public void isAvailable(PluginCall call) {
        PackageManager pm = getContext().getPackageManager();
        boolean hasHardware = pm != null && pm.hasSystemFeature(PackageManager.FEATURE_NFC);
        NfcAdapter adapter = NfcAdapter.getDefaultAdapter(getContext());

        JSObject res = new JSObject();
        res.put("hasHardware", hasHardware && adapter != null);
        res.put("enabled", adapter != null && adapter.isEnabled());
        call.resolve(res);
    }

    @PluginMethod
    public void openNfcSettings(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity unavailable");
            return;
        }
        Intent intent = new Intent(Settings.ACTION_NFC_SETTINGS);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        activity.startActivity(intent);
        call.resolve();
    }

    @PluginMethod
    public void startScan(PluginCall call) {
        NfcAdapter adapter = NfcAdapter.getDefaultAdapter(getContext());
        if (adapter == null) {
            call.reject("Perangkat ini tidak memiliki hardware NFC.");
            return;
        }
        if (!adapter.isEnabled()) {
            call.reject("NFC perangkat sedang mati. Aktifkan NFC terlebih dahulu.");
            return;
        }
        scanActive = true;
        enableDispatchOnUiThread();
        JSObject res = new JSObject();
        res.put("scanning", true);
        call.resolve(res);
    }

    @PluginMethod
    public void stopScan(PluginCall call) {
        scanActive = false;
        disableDispatchOnUiThread();
        call.resolve();
    }

    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        if (scanActive) {
            enableDispatchOnUiThread();
        }
    }

    @Override
    protected void handleOnPause() {
        disableDispatchOnUiThread();
        super.handleOnPause();
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        if (!scanActive || intent == null) {
            return;
        }
        String action = intent.getAction();
        if (
            !NfcAdapter.ACTION_TAG_DISCOVERED.equals(action) &&
            !NfcAdapter.ACTION_TECH_DISCOVERED.equals(action) &&
            !NfcAdapter.ACTION_NDEF_DISCOVERED.equals(action)
        ) {
            return;
        }

        Tag tag = extractTag(intent);
        if (tag == null) {
            emitError("Tag NFC tidak terbaca. Tempelkan kartu lebih stabil di belakang HP.");
            return;
        }

        new Thread(() -> processNfcTag(tag)).start();
    }

    @SuppressWarnings("deprecation")
    private Tag extractTag(Intent intent) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            return intent.getParcelableExtra(NfcAdapter.EXTRA_TAG, Tag.class);
        }
        return intent.getParcelableExtra(NfcAdapter.EXTRA_TAG);
    }

    private void processNfcTag(Tag tag) {
        String uidHex = bytesToHex(tag.getId(), ":");
        String[] techs = tag.getTechList() != null ? tag.getTechList() : new String[0];
        JSArray techArray = new JSArray();
        boolean hasIsoDep = false;
        for (String t : techs) {
            techArray.put(t);
            if (IsoDep.class.getName().equals(t)) {
                hasIsoDep = true;
            }
        }

        String provider = "Kartu e-Money NFC";
        long decodedBalance = -1;
        boolean balanceReadable = false;
        String cardNumber = uidHex.isEmpty() ? "UID Terdeteksi" : uidHex;
        String note = "UID kartu terbaca langsung oleh sensor NFC Android.";

        if (hasIsoDep) {
            IsoDep isoDep = IsoDep.get(tag);
            if (isoDep != null) {
                try {
                    isoDep.setTimeout(1200);
                    isoDep.connect();

                    byte[] hist = isoDep.getHistoricalBytes();
                    String histHex = hist != null ? bytesToHex(hist, "") : "";
                    if (histHex.contains("4D414E44") || histHex.contains("6D616E64")) {
                        provider = "Mandiri e-money";
                    }

                    // Attempt standard Mandiri e-Money applet select + balance inquiry safely
                    byte[] selectCmd = new byte[] {
                        (byte) 0x00, (byte) 0xA4, (byte) 0x04, (byte) 0x00, (byte) 0x08,
                        (byte) 0x00, (byte) 0x00, (byte) 0x00, (byte) 0x00, (byte) 0x00, (byte) 0x00, (byte) 0x00, (byte) 0x01
                    };
                    byte[] selectResp = isoDep.transceive(selectCmd);
                    if (isApduSuccess(selectResp)) {
                        provider = "Mandiri e-money";
                        byte[] balCmd = new byte[] {
                            (byte) 0x00, (byte) 0xB5, (byte) 0x00, (byte) 0x00, (byte) 0x0A
                        };
                        byte[] balResp = isoDep.transceive(balCmd);
                        if (isApduSuccess(balResp) && balResp.length >= 6) {
                            long bal =
                                ((long) (balResp[3] & 0xFF) << 24) |
                                ((long) (balResp[2] & 0xFF) << 16) |
                                ((long) (balResp[1] & 0xFF) << 8) |
                                ((long) (balResp[0] & 0xFF));
                            if (bal >= 0 && bal <= 20000000L) {
                                decodedBalance = bal;
                                balanceReadable = true;
                                note = "Saldo kartu e-money berhasil dibaca via ISO-DEP NFC.";
                            }
                        }
                    }

                    if (!balanceReadable) {
                        note = "Chip ISO-DEP terdeteksi. Saldo terenkripsi SAM bank tidak diekspos secara publik oleh kartu ini.";
                    }
                } catch (Exception ex) {
                    note = "Kartu NFC terdeteksi, namun koneksi ISO-DEP terputus sebelum pembacaan selesai.";
                } finally {
                    try {
                        isoDep.close();
                    } catch (IOException ignored) {
                        // Safe ignore
                    }
                }
            }
        }

        JSObject payload = new JSObject();
        payload.put("uidHex", uidHex);
        payload.put("cardNumber", cardNumber);
        payload.put("provider", provider);
        payload.put("balanceReadable", balanceReadable);
        payload.put("balance", balanceReadable ? decodedBalance : 0);
        payload.put("techs", techArray);
        payload.put("note", note);

        scanActive = false;
        disableDispatchOnUiThread();

        Activity activity = getActivity();
        if (activity != null) {
            activity.runOnUiThread(() -> notifyListeners("nfcCardDetected", payload));
        } else {
            notifyListeners("nfcCardDetected", payload);
        }
    }

    private boolean isApduSuccess(byte[] resp) {
        if (resp == null || resp.length < 2) return false;
        int len = resp.length;
        return (resp[len - 2] == (byte) 0x90) && (resp[len - 1] == (byte) 0x00);
    }

    private String bytesToHex(byte[] bytes, String sep) {
        if (bytes == null || bytes.length == 0) return "";
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < bytes.length; i++) {
            if (i > 0 && !sep.isEmpty()) sb.append(sep);
            sb.append(String.format("%02X", bytes[i]));
        }
        return sb.toString();
    }

    private void emitError(String message) {
        JSObject payload = new JSObject();
        payload.put("message", message);
        Activity activity = getActivity();
        if (activity != null) {
            activity.runOnUiThread(() -> notifyListeners("nfcError", payload));
        } else {
            notifyListeners("nfcError", payload);
        }
    }

    private void enableDispatchOnUiThread() {
        Activity activity = getActivity();
        NfcAdapter adapter = NfcAdapter.getDefaultAdapter(getContext());
        if (activity == null || adapter == null || !adapter.isEnabled()) return;

        activity.runOnUiThread(() -> {
            try {
                Intent intent = new Intent(activity, activity.getClass());
                intent.addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
                int flags = PendingIntent.FLAG_UPDATE_CURRENT;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                    flags |= PendingIntent.FLAG_MUTABLE;
                }
                PendingIntent pendingIntent = PendingIntent.getActivity(activity, 0, intent, flags);
                adapter.enableForegroundDispatch(activity, pendingIntent, null, null);
            } catch (Exception ignored) {
                // Safe ignore if activity is not foregrounded
            }
        });
    }

    private void disableDispatchOnUiThread() {
        Activity activity = getActivity();
        NfcAdapter adapter = NfcAdapter.getDefaultAdapter(getContext());
        if (activity == null || adapter == null) return;

        activity.runOnUiThread(() -> {
            try {
                adapter.disableForegroundDispatch(activity);
            } catch (Exception ignored) {
                // Safe ignore
            }
        });
    }
}
