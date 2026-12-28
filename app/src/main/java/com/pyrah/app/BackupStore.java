package com.pyrah.app;

import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.UriPermission;
import android.database.Cursor;
import android.net.Uri;
import android.provider.DocumentsContract;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Date;
import java.util.List;
import java.util.Locale;

/**
 * Automatic local backup via the Storage Access Framework.
 * The user picks one folder once (persistable URI permission, no
 * broad storage permission). Backup files live OUTSIDE app storage,
 * so they survive uninstall / clear-data; reinstalling and importing
 * pyrah-backup.json restores everything. Fully offline.
 */
public final class BackupStore {
    static final String PREFS = "pyrah_backup";
    static final String LATEST = "pyrah-backup.json";
    static final String TEMP = "pyrah-backup.tmp.json";
    static final int KEEP_DATED = 5;

    private BackupStore() {}

    static SharedPreferences prefs(Context ctx) {
        return ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static void saveFolder(Context ctx, Uri treeUri) {
        try {
            ctx.getContentResolver().takePersistableUriPermission(treeUri,
                    Intent.FLAG_GRANT_READ_URI_PERMISSION
                            | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        } catch (Exception ignored) {
        }
        prefs(ctx).edit()
                .putString("treeUri", treeUri.toString())
                .putString("folderName", folderName(ctx, treeUri))
                .putString("lastError", "")
                .apply();
    }

    static String folderName(Context ctx, Uri treeUri) {
        try {
            String docId = DocumentsContract.getTreeDocumentId(treeUri);
            Uri docUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, docId);
            try (Cursor c = ctx.getContentResolver().query(docUri,
                    new String[]{DocumentsContract.Document.COLUMN_DISPLAY_NAME},
                    null, null, null)) {
                if (c != null && c.moveToFirst()) {
                    String name = c.getString(0);
                    if (name != null && !name.isEmpty()) return name;
                }
            }
        } catch (Exception ignored) {
        }
        return "Chosen folder";
    }

    /** JSON state for the UI: configured / ok / problem + last backup. */
    static String stateJson(Context ctx) {
        JSONObject o = new JSONObject();
        SharedPreferences p = prefs(ctx);
        String uriStr = p.getString("treeUri", "");
        boolean configured = uriStr != null && !uriStr.isEmpty();
        boolean ok = false;
        String problem = "";
        if (configured) {
            Uri treeUri = Uri.parse(uriStr);
            boolean granted = false;
            for (UriPermission perm : ctx.getContentResolver()
                    .getPersistedUriPermissions()) {
                if (perm.getUri().equals(treeUri) && perm.isWritePermission()) {
                    granted = true;
                    break;
                }
            }
            if (!granted) {
                problem = "Folder permission was removed. Pick the folder again.";
            } else {
                try {
                    listChildren(ctx, treeUri);
                    ok = true;
                } catch (Exception e) {
                    problem = "Backup folder is not reachable. It may have been moved or deleted.";
                }
            }
        }
        try {
            o.put("configured", configured);
            o.put("ok", ok);
            o.put("problem", problem);
            o.put("folderName", p.getString("folderName", ""));
            o.put("lastBackupAt", p.getLong("lastBackupAt", 0));
            o.put("lastError", p.getString("lastError", ""));
        } catch (Exception ignored) {
        }
        return o.toString();
    }

    private static class Child {
        String docId;
        String name;
    }

    private static List<Child> listChildren(Context ctx, Uri treeUri) throws Exception {
        String treeDocId = DocumentsContract.getTreeDocumentId(treeUri);
        Uri childrenUri = DocumentsContract.buildChildDocumentsUriUsingTree(
                treeUri, treeDocId);
        List<Child> out = new ArrayList<>();
        try (Cursor c = ctx.getContentResolver().query(childrenUri,
                new String[]{DocumentsContract.Document.COLUMN_DOCUMENT_ID,
                        DocumentsContract.Document.COLUMN_DISPLAY_NAME},
                null, null, null)) {
            if (c == null) throw new Exception("no cursor");
            while (c.moveToNext()) {
                Child ch = new Child();
                ch.docId = c.getString(0);
                ch.name = c.getString(1);
                out.add(ch);
            }
        }
        return out;
    }

    private static Uri childUri(Uri treeUri, String docId) {
        return DocumentsContract.buildDocumentUriUsingTree(treeUri, docId);
    }

    private static Uri findOrCreate(Context ctx, Uri treeUri, String name)
            throws Exception {
        for (Child ch : listChildren(ctx, treeUri)) {
            if (name.equals(ch.name)) return childUri(treeUri, ch.docId);
        }
        String treeDocId = DocumentsContract.getTreeDocumentId(treeUri);
        Uri parentUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, treeDocId);
        Uri created = DocumentsContract.createDocument(
                ctx.getContentResolver(), parentUri, "application/json", name);
        if (created == null) throw new Exception("could not create " + name);
        return created;
    }

    private static void writeVerified(Context ctx, Uri fileUri, String content)
            throws Exception {
        ContentResolver cr = ctx.getContentResolver();
        try (OutputStream out = cr.openOutputStream(fileUri, "wt")) {
            if (out == null) throw new Exception("no output stream");
            out.write(content.getBytes(StandardCharsets.UTF_8));
            out.flush();
        }
        // Verify: read back, must parse and be non-trivial.
        String back;
        try (InputStream in = cr.openInputStream(fileUri)) {
            if (in == null) throw new Exception("no input stream");
            ByteArrayOutputStream buf = new ByteArrayOutputStream();
            byte[] chunk = new byte[8192];
            int n;
            while ((n = in.read(chunk)) > 0) buf.write(chunk, 0, n);
            back = buf.toString("UTF-8");
        }
        if (back.length() < 20) throw new Exception("backup too small");
        new JSONObject(back); // throws if corrupt
    }

    /**
     * Write latest + dated backup, rotate dated files to last 5.
     * Returns result JSON. Never throws to caller.
     */
    static String writeBackup(Context ctx, String content) {
        JSONObject result = new JSONObject();
        SharedPreferences p = prefs(ctx);
        String uriStr = p.getString("treeUri", "");
        try {
            if (uriStr == null || uriStr.isEmpty()) {
                throw new Exception("No backup folder chosen yet.");
            }
            new JSONObject(content); // validate before touching files
            Uri treeUri = Uri.parse(uriStr);
            // Atomic-ish: write + verify temp first, then latest, then dated.
            Uri tempUri = findOrCreate(ctx, treeUri, TEMP);
            writeVerified(ctx, tempUri, content);
            Uri latestUri = findOrCreate(ctx, treeUri, LATEST);
            writeVerified(ctx, latestUri, content);
            String dated = "pyrah-backup-"
                    + new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date())
                    + ".json";
            Uri datedUri = findOrCreate(ctx, treeUri, dated);
            writeVerified(ctx, datedUri, content);
            try {
                DocumentsContract.deleteDocument(ctx.getContentResolver(), tempUri);
            } catch (Exception ignored) {
            }
            rotate(ctx, treeUri);
            long now = System.currentTimeMillis();
            p.edit().putLong("lastBackupAt", now).putString("lastError", "").apply();
            result.put("ok", true);
            result.put("lastBackupAt", now);
            result.put("folderName", p.getString("folderName", ""));
        } catch (Exception e) {
            String msg = e.getMessage() == null ? "Backup failed" : e.getMessage();
            p.edit().putString("lastError", msg).apply();
            try {
                result.put("ok", false);
                result.put("error", msg);
            } catch (Exception ignored) {
            }
        }
        return result.toString();
    }

    private static void rotate(Context ctx, Uri treeUri) {
        try {
            List<Child> dated = new ArrayList<>();
            for (Child ch : listChildren(ctx, treeUri)) {
                if (ch.name != null
                        && ch.name.matches("pyrah-backup-\\d{4}-\\d{2}-\\d{2}\\.json")) {
                    dated.add(ch);
                }
            }
            Collections.sort(dated, (a, b) -> b.name.compareTo(a.name));
            for (int i = KEEP_DATED; i < dated.size(); i++) {
                try {
                    DocumentsContract.deleteDocument(ctx.getContentResolver(),
                            childUri(treeUri, dated.get(i).docId));
                } catch (Exception ignored) {
                }
            }
        } catch (Exception ignored) {
        }
    }
}
