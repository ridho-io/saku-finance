package com.saku.finance;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

@CapacitorPlugin(name = "SakuFileShare")
public class SakuFileSharePlugin extends Plugin {
    @PluginMethod
    public void shareText(PluginCall call) {
        String title = call.getString("title", "Bagikan dari Saku");
        String text = call.getString("text", "");
        if (text == null || text.isEmpty()) {
            call.reject("Teks kosong");
            return;
        }

        Intent intent = new Intent(Intent.ACTION_SEND);
        intent.setType("text/plain");
        intent.putExtra(Intent.EXTRA_SUBJECT, title);
        intent.putExtra(Intent.EXTRA_TEXT, text);
        Intent chooser = Intent.createChooser(intent, title);
        chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(chooser);

        JSObject res = new JSObject();
        res.put("shared", true);
        call.resolve(res);
    }

    @PluginMethod
    public void shareTextFile(PluginCall call) {
        String filename = sanitizeFilename(call.getString("filename", "saku-export.txt"));
        String content = call.getString("content", "");
        String mimeType = call.getString("mimeType", "text/plain");
        String title = call.getString("title", filename);

        if (content == null) content = "";
        shareBytes(filename, content.getBytes(StandardCharsets.UTF_8), mimeType, title, call);
    }

    @PluginMethod
    public void shareBase64File(PluginCall call) {
        String filename = sanitizeFilename(call.getString("filename", "saku-card.png"));
        String base64Data = call.getString("base64Data", "");
        String mimeType = call.getString("mimeType", "image/png");
        String title = call.getString("title", filename);

        if (base64Data == null || base64Data.isEmpty()) {
            call.reject("Data berkas kosong");
            return;
        }
        int commaIdx = base64Data.indexOf(',');
        String cleanBase64 = commaIdx >= 0 ? base64Data.substring(commaIdx + 1) : base64Data;
        byte[] bytes = Base64.decode(cleanBase64, Base64.DEFAULT);
        shareBytes(filename, bytes, mimeType, title, call);
    }

    @PluginMethod
    public void saveToDownloads(PluginCall call) {
        String filename = sanitizeFilename(call.getString("filename", "saku-export.txt"));
        String mimeType = call.getString("mimeType", "application/octet-stream");
        String textContent = call.getString("content", null);
        String base64Data = call.getString("base64Data", null);

        byte[] bytes;
        if (base64Data != null && !base64Data.isEmpty()) {
            int commaIdx = base64Data.indexOf(',');
            String cleanBase64 = commaIdx >= 0 ? base64Data.substring(commaIdx + 1) : base64Data;
            bytes = Base64.decode(cleanBase64, Base64.DEFAULT);
        } else if (textContent != null) {
            bytes = textContent.getBytes(StandardCharsets.UTF_8);
        } else {
            call.reject("Konten file tidak ditemukan");
            return;
        }

        try {
            Context ctx = getContext();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ContentValues values = new ContentValues();
                values.put(MediaStore.Downloads.DISPLAY_NAME, filename);
                values.put(MediaStore.Downloads.MIME_TYPE, mimeType);
                values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Saku");
                ContentResolver resolver = ctx.getContentResolver();
                Uri uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                if (uri == null) {
                    call.reject("Gagal membuat file di folder Downloads");
                    return;
                }
                try (OutputStream out = resolver.openOutputStream(uri)) {
                    if (out == null) {
                        call.reject("Gagal menulis file");
                        return;
                    }
                    out.write(bytes);
                }
                JSObject res = new JSObject();
                res.put("saved", true);
                res.put("location", "Downloads/Saku/" + filename);
                call.resolve(res);
                return;
            }

            File dir = ctx.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
            if (dir == null) dir = ctx.getFilesDir();
            if (!dir.exists()) dir.mkdirs();
            File target = new File(dir, filename);
            try (FileOutputStream fos = new FileOutputStream(target)) {
                fos.write(bytes);
            }
            JSObject res = new JSObject();
            res.put("saved", true);
            res.put("location", target.getAbsolutePath());
            call.resolve(res);
        } catch (Exception ex) {
            call.reject("Gagal menyimpan file: " + ex.getMessage());
        }
    }

    private void shareBytes(
        String filename,
        byte[] bytes,
        String mimeType,
        String title,
        PluginCall call
    ) {
        try {
            Context ctx = getContext();
            File exportDir = new File(ctx.getCacheDir(), "exports");
            if (!exportDir.exists()) exportDir.mkdirs();

            File outFile = new File(exportDir, filename);
            try (FileOutputStream fos = new FileOutputStream(outFile)) {
                fos.write(bytes);
            }

            Uri uri = FileProvider.getUriForFile(ctx, ctx.getPackageName() + ".fileprovider", outFile);
            Intent sendIntent = new Intent(Intent.ACTION_SEND);
            sendIntent.setType(mimeType);
            sendIntent.putExtra(Intent.EXTRA_STREAM, uri);
            sendIntent.putExtra(Intent.EXTRA_SUBJECT, title);
            sendIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

            Intent chooser = Intent.createChooser(sendIntent, title);
            chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(chooser);

            JSObject res = new JSObject();
            res.put("shared", true);
            res.put("filename", filename);
            call.resolve(res);
        } catch (Exception ex) {
            call.reject("Gagal membagikan berkas: " + ex.getMessage());
        }
    }

    private String sanitizeFilename(String raw) {
        if (raw == null || raw.trim().isEmpty()) return "saku-export.dat";
        String clean = raw.replaceAll("[^a-zA-Z0-9._-]", "_").replace("..", "_");
        return clean.isEmpty() ? "saku-export.dat" : clean;
    }
}
