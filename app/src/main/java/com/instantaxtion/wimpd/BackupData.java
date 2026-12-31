package com.instantaxtion.wimpd;

import android.content.*;
import org.json.*;
import java.time.*;
import java.util.*;

/** Only payment data travels with a backup. Android permissions and update state stay on the phone. */
final class BackupData {
    final long saved;
    final JSONArray payments, inbox;
    final Set<String> sent = new HashSet<>();
    final String day;
    final String json;
    int paidCount;
    int reminders;

    static BackupData capture(Context context) throws JSONException {
        synchronized (ReminderReceiver.class) {
            SharedPreferences prefs = ReminderReceiver.store(context);
            JSONObject snapshot = new JSONObject().put("version", 1).put("saved", System.currentTimeMillis())
                    .put("payments", new JSONArray(prefs.getString("data", "[]")))
                    .put("inbox", new JSONArray(prefs.getString(ReminderReceiver.INBOX, "[]")))
                    .put("day", prefs.getString("date", LocalDate.now().toString()))
                    .put("sent", new JSONArray(prefs.getStringSet("sent", Collections.emptySet())));
            return new BackupData(snapshot.toString());
        }
    }

    private static void require(boolean ok) throws JSONException {
        if (!ok) throw new JSONException("Invalid WIMPD backup");
    }

    private static long number(Object value, long min, long max) throws JSONException {
        require(value instanceof Integer || value instanceof Long);
        long n = ((Number) value).longValue();
        require(n >= min && n <= max);
        return n;
    }

    private static String text(JSONObject obj, String key) throws JSONException {
        Object value = obj.get(key);
        require(value instanceof String);
        return (String)value;
    }

    private static void tag(String value) throws JSONException {
        require(value.matches("[0-9a-f]{32}/[0-9]{4}-[0-9]{2}-[0-9]{2}/[0-9]{1,2}"));
        LocalDate.parse(value.substring(33, 43));
    }

    // A checksum detects file damage, not trust. Validate fields before the WebView or scheduler sees them.
    BackupData(String encoded) throws JSONException {
        JSONObject root = new JSONObject(encoded);
        number(root.get("version"), 1, 1);
        saved = number(root.get("saved"), 1, 253402300799999L);
        payments = root.getJSONArray("payments");
        inbox = root.getJSONArray("inbox");
        day = LocalDate.parse(text(root, "day")).toString();
        JSONArray sentTags = root.getJSONArray("sent");
        for (int i = 0; i < sentTags.length(); i++) {
            String key = sentTags.getString(i);
            tag(key);
            sent.add(key);
        }
        require(payments.length() <= 2000 && inbox.length() <= 100);
        Set<String> ids = new HashSet<>();
        for (int i = 0; i < payments.length(); i++) {
            JSONObject p = payments.getJSONObject(i);
            String id = text(p, "id"), name = text(p, "name");
            require(id.matches("[a-f0-9]{32}") && ids.add(id));
            require(!name.trim().isEmpty() && name.length() <= 60);
            require(text(p, "color").matches("#[0-9A-Fa-f]{6}"));
            require(text(p, "icon").matches("wallet|home|car|phone|bank|school|card|bolt|wifi|heart|shield|bag|play|music|water|cash"));
            number(p.get("cents"), 1, 99999999999L);
            int due = (int)number(p.get("day"), 1, 31);
            YearMonth first = YearMonth.parse(text(p, "start"));
            require(first.getYear() >= 1900 && first.getYear() <= 2199);
            String frequency = p.has("frequency") ? text(p, "frequency") : "monthly";
            require(frequency.matches("monthly|yearly|biweekly"));
            require(frequency.equals("monthly") || due <= first.lengthOfMonth());
            require(text(p, "time").matches("([01][0-9]|2[0-3]):[0-5][0-9]"));
            require(p.get("enabled") instanceof Boolean);
            if (p.has("autopay")) require(p.get("autopay") instanceof Boolean);
            JSONArray leads = p.getJSONArray("alerts");
            Set<Long> unique = new HashSet<>();
            for (int j = 0; j < leads.length(); j++) require(unique.add(number(leads.get(j), 0, 90)));
            if (p.getBoolean("enabled")) require(leads.length() > 0);
            if (ReminderReceiver.remindersActive(p)) reminders++;
            JSONArray paid = p.getJSONArray("paid");
            Set<String> paidKeys = new HashSet<>();
            paidCount += paid.length();
            for (int j = 0; j < paid.length(); j++) {
                String key = paid.getString(j);
                require(paid.get(j) instanceof String && key.matches("[0-9]{4}-[0-9]{2}(-[0-9]{2})?"));
                if (frequency.equals("biweekly")) LocalDate.parse(key);
                else YearMonth.parse(key);
                paidKeys.add(key);
            }
            if (p.has("paidOff")) {
                JSONObject payoff = p.getJSONObject("paidOff");
                String key = text(payoff, "key");
                require(paidKeys.contains(key) && payoff.get("wasPaid") instanceof Boolean);
                Schedule rule = new Schedule(frequency, first, due);
                YearMonth month = YearMonth.parse(key.substring(0, 7));
                require(rule.dates(month).contains(key.length() == 10 ? LocalDate.parse(key) : Schedule.due(month, due)));
            }
            // Older backups have installment keys only. Never infer when a bill was paid.
            if (p.has("paidAt")) {
                JSONObject dates = p.getJSONObject("paidAt");
                for (Iterator<String> it = dates.keys(); it.hasNext();) {
                    String key = it.next();
                    require(paidKeys.contains(key));
                    JSONObject entry = dates.getJSONObject(key);
                    LocalDate date = LocalDate.parse(text(entry, "date"));
                    require(date.getYear() >= 1900 && date.getYear() <= 2199);
                    number(entry.get("recorded"), 1, 253402300799999L);
                }
            }
        }
        for (int i = 0; i < inbox.length(); i++) {
            JSONObject entry = inbox.getJSONObject(i);
            String id = text(entry, "id"), date = text(entry, "due");
            require(ids.contains(id) && entry.get("unread") instanceof Boolean);
            LocalDate.parse(date);
            tag(text(entry, "tag"));
            require(entry.getString("tag").startsWith(id + "/" + date + "/"));
            require(text(entry, "key").matches("[0-9]{4}-[0-9]{2}(-[0-9]{2})?"));
            number(entry.get("posted"), 1, 253402300799999L);
        }
        json = root.toString();
    }

    boolean restore(Context context) {
        synchronized (ReminderReceiver.class) {
            SharedPreferences prefs = ReminderReceiver.store(context);
            // SharedPreferences updates its in-memory map even if the disk write fails.
            SharedPreferences.Editor rollback = prefs.edit()
                    .putString("data", prefs.getString("data", "[]"))
                    .putString(ReminderReceiver.INBOX, prefs.getString(ReminderReceiver.INBOX, "[]"))
                    .putString("date", prefs.getString("date", ""))
                    .putStringSet("sent", prefs.getStringSet("sent", Collections.emptySet()));
            boolean committed = prefs.edit().putString("data", payments.toString())
                    .putString(ReminderReceiver.INBOX, inbox.toString())
                    .putString("date", day).putStringSet("sent", sent).commit();
            if (!committed) {
                rollback.commit();
                return false;
            }
            ReminderReceiver.refresh(context);
            return true;
        }
    }
}
