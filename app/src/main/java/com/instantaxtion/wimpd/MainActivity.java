package com.instantaxtion.wimpd;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.graphics.Insets;
import android.os.*;
import android.provider.Settings;
import android.webkit.*;
import android.widget.FrameLayout;
import org.json.*;
import java.io.*;

public final class MainActivity extends Activity {
    private static final String ORIGIN = "https://appassets.androidplatform.net/";
    private WebView web;
    private Updates updates;
    private boolean checking;
    private boolean manualCheck;
    private final android.content.SharedPreferences.OnSharedPreferenceChangeListener inboxListener =
            (prefs, key) -> {
                if (ReminderReceiver.INBOX.equals(key)) {
                    web.evaluateJavascript("window.onInboxChanged && window.onInboxChanged()", null);
                }
            };

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        updates = new Updates(this);
        ReminderReceiver.createChannel(this);
        FrameLayout root = new FrameLayout(this);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((v, insets) -> {
                Insets i = insets.getInsets(android.view.WindowInsets.Type.systemBars()
                        | android.view.WindowInsets.Type.displayCutout() | android.view.WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return android.view.WindowInsets.CONSUMED;
            });
        }
        web = new WebView(this);
        web.setBackgroundColor(0xff101117);
        root.addView(web);
        setContentView(root);
        WebSettings settings = web.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setJavaScriptEnabled(true);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        web.addJavascriptInterface(new Payments(), "Wimpd");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest request) {
                return true;
            }

            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
                String url = req.getUrl().toString();
                if (!url.startsWith(ORIGIN)) return new WebResourceResponse("text/plain", "UTF-8", null);
                String file = url.substring(ORIGIN.length());
                String type;
                switch (file) {
                    case "index.html": type = "text/html"; break;
                    case "style.css": type = "text/css"; break;
                    case "app.js": type = "application/javascript"; break;
                    case "DMSans.ttf": type = "font/ttf"; break;
                    default: return new WebResourceResponse("text/plain", "UTF-8", null);
                }
                try {
                    return new WebResourceResponse(type, null, getAssets().open(file));
                } catch (IOException e) {
                    return new WebResourceResponse(type, null, null);
                }
            }
            @Override public void onPageFinished(WebView v, String url) {
                openPayment();
            }
        });
        web.loadUrl(ORIGIN + "index.html");
    }

    private void checkUpdates(boolean manual) {
        if (!manual && !updates.due()) return;
        manualCheck |= manual;
        if (checking) return;
        checking = true;
        new Thread(() -> {
            boolean success;
            try {
                updates.check();
                success = true;
            } catch (IOException | JSONException | SecurityException e) {
                success = false;
            }
            final boolean ok = success;
            runOnUiThread(() -> {
                if (isDestroyed()) return;
                checking = false;
                web.evaluateJavascript("window.updateResult && window.updateResult(" + ok + "," + manualCheck + ")", null);
                manualCheck = false;
            });
        }, "WimpdReleaseCheck").start();
    }

    private final class Payments {
        @JavascriptInterface public String available() { return updates.available(); }
        @JavascriptInterface public String version() { return updates.installed; }
        @JavascriptInterface public void check() { runOnUiThread(() -> checkUpdates(true)); }
        @JavascriptInterface public void download() {
            runOnUiThread(() -> {
                String url = updates.download();
                if (url.isEmpty()) return;
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, android.net.Uri.parse(url)));
                } catch (android.content.ActivityNotFoundException e) {
                    web.evaluateJavascript("toast('No browser available')", null);
                }
            });
        }
        @JavascriptInterface public void preview() {
            runOnUiThread(() -> {
                android.media.MediaPlayer ding = android.media.MediaPlayer.create(MainActivity.this, R.raw.wimpd_ding);
                if (ding == null) return;
                ding.setOnCompletionListener(android.media.MediaPlayer::release);
                ding.setOnErrorListener((player, what, extra) -> { player.release(); return true; });
                ding.start();
            });
        }
        @JavascriptInterface public void soundSettings() {
            runOnUiThread(() -> startActivity(new Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS)
                    .putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName())
                    .putExtra(Settings.EXTRA_CHANNEL_ID, ReminderReceiver.channelId(MainActivity.this))));
        }

        @JavascriptInterface public String alerts() {
            return ReminderReceiver.store(MainActivity.this).getString(ReminderReceiver.INBOX, "[]");
        }
        @JavascriptInterface public void readAlerts() {
            ReminderReceiver.markRead(MainActivity.this, null);
        }
        @JavascriptInterface public String read() {
            return ReminderReceiver.store(MainActivity.this).getString("data", "[]");
        }
        @JavascriptInterface public boolean save(String json) {
            try {
                new JSONArray(json);
            } catch (JSONException invalid) {
                return false;
            }
            if (!ReminderReceiver.store(MainActivity.this).edit().putString("data", json).commit()) return false;
            ReminderReceiver.refresh(MainActivity.this);
            return true;
        }
        @JavascriptInterface public boolean allowed() {
            return ReminderReceiver.allowed(MainActivity.this);
        }
        @JavascriptInterface public void ask() {
            runOnUiThread(() -> {
                if (allowed()) return;
                if (Build.VERSION.SDK_INT >= 33 &&
                        checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
                                != android.content.pm.PackageManager.PERMISSION_GRANTED &&
                        (!ReminderReceiver.store(MainActivity.this).getBoolean("asked", false)
                         || shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS))) {
                    ReminderReceiver.store(MainActivity.this).edit().putBoolean("asked", true).apply();
                    requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 1);
                } else {
                    startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                            .putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName()));
                }
            });
        }
    }

    @Override protected void onResume() {
        super.onResume();
        ReminderReceiver.store(this).registerOnSharedPreferenceChangeListener(inboxListener);
        refresh();
        checkUpdates(false);
    }

    @Override protected void onPause() {
        ReminderReceiver.store(this).unregisterOnSharedPreferenceChangeListener(inboxListener);
        super.onPause();
    }

    private void refresh() {
        ReminderReceiver.refresh(this);
        web.evaluateJavascript("window.onWake && window.onWake()", null);
    }

    @Override public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(requestCode, permissions, results);
        refresh();
    }

    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        openPayment();
    }

    private void openPayment() {
        String id = getIntent().getStringExtra("payment");
        String month = getIntent().getStringExtra("month");
        if (id == null || month == null || !month.matches("[12][0-9]{3}-(0[1-9]|1[0-2])(-[0-9]{2})?")) return;
        String tag = getIntent().getStringExtra("alert");
        if (tag != null && tag.startsWith(id + "/")) ReminderReceiver.markRead(this, tag);
        web.evaluateJavascript("window.openPayment && window.openPayment(" +
                JSONObject.quote(id) + "," + JSONObject.quote(month) + ")", null);
        getIntent().removeExtra("payment");
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("window.goBack && window.goBack()", handled -> {
            if (!"true".equals(handled)) super.onBackPressed();
        });
    }
}
