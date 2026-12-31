package com.instantaxtion.wimpd;

import android.content.Context;
import android.content.SharedPreferences;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import org.json.*;

final class Updates {
    private static final String REPO = "InstantAxtion/WIMPD";
    private static final String API = "https://api.github.com/repos/" + REPO + "/releases/latest";
    private static final long PERIOD = 12L * 60 * 60 * 1000;
    private final SharedPreferences prefs;
    final String installed;

    Updates(Context context) {
        prefs = context.getSharedPreferences("updates", Context.MODE_PRIVATE);
        try {
            installed = context.getPackageManager().getPackageInfo(context.getPackageName(), 0).versionName;
        } catch (android.content.pm.PackageManager.NameNotFoundException impossible) {
            throw new IllegalStateException(impossible);
        }
    }

    static boolean newer(String tag, String local) {
        if (!tag.matches("v[0-9]{1,6}([.][0-9]{1,6}){2}") || local == null ||
                !local.matches("[0-9]{1,6}([.][0-9]{1,6}){2}")) return false;
        String[] remote = tag.substring(1).split("[.]");
        String[] current = local.split("[.]");
        for (int i = 0; i < 3; i++) {
            int diff = Integer.parseInt(remote[i]) - Integer.parseInt(current[i]);
            if (diff != 0) return diff > 0;
        }
        return false;
    }

    String available() {
        String tag = prefs.getString("latest", "");
        return newer(tag, installed) ? tag : "";
    }

    // Never open an arbitrary URL returned by a remote server.
    String download() {
        String tag = available();
        if (tag.isEmpty()) return "";
        if (prefs.getBoolean("attached", false)) {
            return "https://github.com/" + REPO + "/releases/download/" + tag + "/WIMPD.apk";
        }
        return "https://github.com/" + REPO + "/raw/refs/tags/" + tag + "/downloads/WIMPD.apk";
    }

    boolean due() {
        long elapsed = System.currentTimeMillis() - prefs.getLong("checked", 0);
        return elapsed < 0 || elapsed >= PERIOD;
    }

    void record(JSONObject release) throws JSONException {
        String tag = release.getString("tag_name");
        if (!tag.matches("v[0-9]{1,6}([.][0-9]{1,6}){2}") ||
                release.optBoolean("prerelease") || release.optBoolean("draft")) {
            throw new JSONException("Expected a stable WIMPD release");
        }
        boolean attached = false;
        JSONArray assets = release.optJSONArray("assets");
        if (assets != null) {
            for (int i=0; i<assets.length(); i++) {
                if ("WIMPD.apk".equals(assets.getJSONObject(i).optString("name"))) attached = true;
            }
        }
        prefs.edit().putString("latest", tag).putBoolean("attached", attached).apply();
    }

    // This request never reads payment storage and never requires credentials.
    void check() throws IOException, JSONException {
        prefs.edit().putLong("checked", System.currentTimeMillis()).apply();
        HttpURLConnection connection = (HttpURLConnection)new URL(API).openConnection();
        try {
            connection.setConnectTimeout(6000);
            connection.setReadTimeout(6000);
            connection.setInstanceFollowRedirects(false);
            connection.setRequestProperty("User-Agent", "WIMPD-Android");
            connection.setRequestProperty("Accept", "application/vnd.github+json");
            if (connection.getResponseCode() != 200) throw new IOException("No accessible release");
            try (Reader reader = new InputStreamReader(connection.getInputStream(), StandardCharsets.UTF_8)) {
                StringBuilder json = new StringBuilder();
                char[] buffer = new char[4096];
                int n;
                while ((n = reader.read(buffer)) != -1) {
                    if (json.length() + n > 512000) throw new IOException("Release too large");
                    json.append(buffer, 0, n);
                }
                record(new JSONObject(json.toString()));
            }
        } finally {
            connection.disconnect();
        }
    }
}
