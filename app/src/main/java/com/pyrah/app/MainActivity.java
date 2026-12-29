package com.pyrah.app;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.Manifest;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.graphics.Color;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/**
 * Pyrah: single-activity WebView shell.
 * The whole app UI/logic lives in assets/index.html; data persists in
 * WebView localStorage on-device. This class only provides:
 *  - Android back button routed to the in-app navigation stack
 *    (window.__handleBack in index.html); exits only at Home
 *  - vibration for rest-timer / rep-counter feedback
 *  - JSON backup export/import via the system file picker (SAF)
 */
public class MainActivity extends Activity {
    private static final int REQ_EXPORT = 1001;
    private static final int REQ_IMPORT = 1002;
    private static final int REQ_NOTIF = 1003;
    private static final int REQ_BACKUP_FOLDER = 1004;

    private WebView webView;
    private String pendingExportContent;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // Gym-friendly: screen stays on while logging sets.
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        webView = new WebView(this);
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true); // localStorage persistence
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setSupportZoom(false);

        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                if (url != null && (url.startsWith("http://") || url.startsWith("https://"))) {
                    // Any external link opens outside; app itself stays offline.
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                    } catch (Exception ignored) {
                    }
                    return true;
                }
                return false;
            }
        });
        webView.addJavascriptInterface(new Bridge(), "AndroidBridge");
        setContentView(webView);
        webView.loadUrl("file:///android_asset/index.html");
        handleOpenIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleOpenIntent(intent);
    }

    private void handleOpenIntent(Intent intent) {
        if (intent == null) return;
        final String screen = intent.getStringExtra("open_screen");
        if (screen == null || webView == null) return;
        webView.postDelayed(() -> webView.evaluateJavascript(
                "window.__openScreen && window.__openScreen("
                        + JSONObject.quote(screen) + ")", null), 600);
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions,
                                           int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_NOTIF) {
            boolean granted = grantResults.length > 0
                    && grantResults[0] == PackageManager.PERMISSION_GRANTED;
            if (webView != null) {
                webView.evaluateJavascript(
                        "window.__notifPermission && window.__notifPermission("
                                + granted + ")", null);
            }
        }
    }

    /** Status/navigation bars follow the in-app theme (dark default). */
    private void applyNativeTheme(boolean light) {
        Window w = getWindow();
        w.setStatusBarColor(light ? Color.rgb(250, 250, 250) : Color.rgb(10, 10, 11));
        w.setNavigationBarColor(light ? Color.rgb(250, 250, 250) : Color.rgb(10, 10, 11));
        if (Build.VERSION.SDK_INT >= 23) {
            int flags = w.getDecorView().getSystemUiVisibility();
            if (light) flags |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
            else flags &= ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
            if (Build.VERSION.SDK_INT >= 26) {
                if (light) flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                else flags &= ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            }
            w.getDecorView().setSystemUiVisibility(flags);
        }
        if (webView != null) webView.setBackgroundColor(
                light ? Color.rgb(250, 250, 250) : Color.rgb(10, 10, 11));
    }

    public class Bridge {
        @JavascriptInterface
        public void setTheme(String resolved) {
            final boolean light = "light".equals(resolved);
            runOnUiThread(() -> applyNativeTheme(light));
        }

        @JavascriptInterface
        public void vibrate(int ms) {
            try {
                Vibrator v = (Vibrator) getSystemService(VIBRATOR_SERVICE);
                if (v != null) {
                    v.vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE));
                }
            } catch (Exception ignored) {
            }
        }

        @JavascriptInterface
        public String getNotificationState() {
            if (Build.VERSION.SDK_INT < 33) return "granted";
            return checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
                    == PackageManager.PERMISSION_GRANTED ? "granted" : "denied";
        }

        @JavascriptInterface
        public void requestNotificationPermission() {
            if (Build.VERSION.SDK_INT >= 33) {
                runOnUiThread(() -> requestPermissions(
                        new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQ_NOTIF));
            } else if (webView != null) {
                webView.evaluateJavascript(
                        "window.__notifPermission && window.__notifPermission(true)", null);
            }
        }

        @JavascriptInterface
        public void scheduleNotifications(String json) {
            Notify.syncAndSchedule(MainActivity.this, json);
        }

        @JavascriptInterface
        public void testNotification() {
            Notify.show(MainActivity.this, Notify.ID_TEST, Notify.CH_STREAK,
                    "Pyrah 🔥 Test notification",
                    "Streak alerts are working. Train with purpose.", "home");
        }

        @JavascriptInterface
        public void notifyMilestone(String title, String body) {
            Notify.show(MainActivity.this, Notify.ID_MILESTONE,
                    Notify.CH_MILESTONE, title, body, "profile");
        }

        @JavascriptInterface
        public void updateLiveWorkout(String json) {
            Notify.updateLiveWorkout(MainActivity.this, json);
        }

        @JavascriptInterface
        public void stopLiveWorkout() {
            Notify.stopLiveWorkout(MainActivity.this);
        }

        @JavascriptInterface
        public void saveTextFile(String filename, String content) {
            pendingExportContent = content;
            Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
            intent.addCategory(Intent.CATEGORY_OPENABLE);
            intent.setType("application/json");
            intent.putExtra(Intent.EXTRA_TITLE, filename);
            runOnUiThread(() -> startActivityForResult(intent, REQ_EXPORT));
        }

        @JavascriptInterface
        public void pickBackupFolder() {
            Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION
                    | Intent.FLAG_GRANT_WRITE_URI_PERMISSION
                    | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
            runOnUiThread(() -> startActivityForResult(intent, REQ_BACKUP_FOLDER));
        }

        @JavascriptInterface
        public String getBackupState() {
            return BackupStore.stateJson(MainActivity.this);
        }

        @JavascriptInterface
        public void writeAutoBackup(String content) {
            new Thread(() -> {
                String result = BackupStore.writeBackup(MainActivity.this, content);
                runOnUiThread(() -> {
                    if (webView != null) {
                        webView.evaluateJavascript(
                                "window.__backupDone && window.__backupDone("
                                        + org.json.JSONObject.quote(result) + ")", null);
                    }
                });
            }).start();
        }

        @JavascriptInterface
        public void openTextFile() {
            Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
            intent.addCategory(Intent.CATEGORY_OPENABLE);
            intent.setType("*/*");
            runOnUiThread(() -> startActivityForResult(intent, REQ_IMPORT));
        }
    }


    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_EXPORT) {
            boolean ok = false;
            if (resultCode == RESULT_OK && data != null && data.getData() != null
                    && pendingExportContent != null) {
                try (OutputStream out = getContentResolver().openOutputStream(data.getData())) {
                    if (out != null) {
                        out.write(pendingExportContent.getBytes(StandardCharsets.UTF_8));
                        ok = true;
                    }
                } catch (Exception ignored) {
                }
            }
            pendingExportContent = null;
            webView.evaluateJavascript("window.__exportDone && window.__exportDone(" + ok + ")", null);
        } else if (requestCode == REQ_BACKUP_FOLDER) {
            boolean ok = false;
            if (resultCode == RESULT_OK && data != null && data.getData() != null) {
                BackupStore.saveFolder(this, data.getData());
                ok = true;
            }
            final boolean picked = ok;
            webView.evaluateJavascript(
                    "window.__backupFolderPicked && window.__backupFolderPicked("
                            + picked + ")", null);
        } else if (requestCode == REQ_IMPORT) {
            if (resultCode == RESULT_OK && data != null && data.getData() != null) {
                try (InputStream in = getContentResolver().openInputStream(data.getData());
                     BufferedReader reader = new BufferedReader(
                             new InputStreamReader(in, StandardCharsets.UTF_8))) {
                    StringBuilder sb = new StringBuilder();
                    String line;
                    while ((line = reader.readLine()) != null) sb.append(line).append('\n');
                    webView.evaluateJavascript(
                            "window.__importData && window.__importData("
                                    + JSONObject.quote(sb.toString()) + ")", null);
                } catch (Exception ignored) {
                }
            }
        }
    }

    /**
     * Back navigation: the UI is a single-page app that swaps screens in
     * JS without URL/history entries, so WebView.canGoBack() is always
     * false. Ask the in-app navigation stack first
     * (window.__handleBack(): modal -> picker -> previous screen ->
     * tab root to Home) and only exit when it returns false (Home with
     * nothing open). android:enableOnBackInvokedCallback="false" in the
     * manifest keeps onBackPressed reliably invoked on Android 13+
     * (targetSdk 34 predictive back would otherwise bypass it).
     */
    @Override
    public void onBackPressed() {
        if (webView == null) {
            super.onBackPressed();
            return;
        }
        webView.evaluateJavascript(
                "window.__handleBack ? window.__handleBack() : false",
                value -> {
                    if (!"true".equals(value)) {
                        super.onBackPressed();
                    }
                });
    }
}
