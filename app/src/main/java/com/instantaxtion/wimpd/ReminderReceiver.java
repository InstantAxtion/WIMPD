package com.instantaxtion.wimpd;

import android.app.*;
import android.content.*;
import android.media.AudioAttributes;
import android.net.Uri;
import android.provider.Settings;
import org.json.*;
import java.time.*;
import java.util.*;

public final class ReminderReceiver extends BroadcastReceiver {
    static final String INBOX = "delivered";
    private static final int MAX_DELIVERED = 100;
    private static final String OLD_CHANNEL = "payment_alerts";
    private static final String CHANNEL = "payment_ding";

    private static Schedule schedule(JSONObject p) throws JSONException {
        return new Schedule(p.optString("frequency", "monthly"),
                YearMonth.parse(p.getString("start")), p.getInt("day"));
    }

    // Keep the reminder choices so reopening the bill restores its schedule.
    static boolean remindersActive(JSONObject p) throws JSONException {
        return !p.has("paidOff") && p.getBoolean("enabled");
    }

    static String channelId(Context context) {
        NotificationManager nm = context.getSystemService(NotificationManager.class);
        return nm.getNotificationChannel(CHANNEL) != null ? CHANNEL : OLD_CHANNEL;
    }

    static SharedPreferences store(Context context) {
        return context.getSharedPreferences("payments", Context.MODE_PRIVATE);
    }

    static void createChannel(Context context) {
        NotificationManager nm = context.getSystemService(NotificationManager.class);
        if (nm.getNotificationChannel(CHANNEL) != null) return;
        // Sound cannot be changed on an existing Android channel. Keep the
        // original channel when the user has muted or customized it.
        NotificationChannel old = nm.getNotificationChannel(OLD_CHANNEL);
        if (old != null && (old.getImportance() != NotificationManager.IMPORTANCE_DEFAULT
                || !Settings.System.DEFAULT_NOTIFICATION_URI.equals(old.getSound())
                || old.shouldVibrate() || old.shouldShowLights() || !old.canShowBadge())) return;
        NotificationChannel channel = new NotificationChannel(CHANNEL, "Payment reminders",
                NotificationManager.IMPORTANCE_DEFAULT);
        channel.setDescription("Upcoming and same-day payment alerts");
        Uri sound = Uri.parse("android.resource://" + context.getPackageName() + "/raw/wimpd_ding");
        channel.setSound(sound, new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
        nm.createNotificationChannel(channel);
        if (old != null) nm.deleteNotificationChannel(OLD_CHANNEL);
    }

    static boolean allowed(Context context) {
        NotificationManager nm = context.getSystemService(NotificationManager.class);
        NotificationChannel channel = nm.getNotificationChannel(channelId(context));
        return nm.areNotificationsEnabled() && channel != null
                && channel.getImportance() != NotificationManager.IMPORTANCE_NONE;
    }

    @Override public void onReceive(Context context, Intent intent) {
        createChannel(context);
        refresh(context);
    }

    private static String title(String name) {
        String clean = name.replaceAll("[\\p{Cntrl}\\p{Zl}\\p{Zp}]+", " ").trim();
        return clean.codePointCount(0, clean.length()) > 32
                ? clean.substring(0, clean.offsetByCodePoints(0, 31)) + "…" : clean;
    }

    private static void show(Context context, JSONObject payment, Schedule.Alert alert) throws JSONException {
        Intent open = new Intent(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP)
                .putExtra("alert", alert.key())
                .putExtra("payment", alert.id).putExtra("month", schedule(payment).paymentKey(alert.due));
        PendingIntent tap = PendingIntent.getActivity(context, alert.key().hashCode(), open,
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        String name = payment.getString("name");
        String title = title(name);
        String body = alert.message(payment.getLong("cents"));
        Notification notification = new Notification.Builder(context, channelId(context))
                .setSmallIcon(R.drawable.notification).setColor(context.getColor(R.color.coral))
                .setContentTitle(title).setContentText(body)
                .setStyle(new Notification.BigTextStyle().bigText(name + "\n" + body))
                .setVisibility(Notification.VISIBILITY_PRIVATE)
                .setContentIntent(tap).setAutoCancel(true).setOnlyAlertOnce(true)
                .setCategory(Notification.CATEGORY_REMINDER).build();
        context.getSystemService(NotificationManager.class).notify(alert.key(), 1, notification);
    }

    // The inbox stores only references to posted reminders. Scheduled alerts
    // never enter it. Reading one Android notification leaves others unread.
    private static JSONArray inbox(SharedPreferences prefs) {
        try {
            return new JSONArray(prefs.getString(INBOX, "[]"));
        } catch (JSONException invalid) {
            return new JSONArray();
        }
    }

    static synchronized void markRead(Context context, String tag) {
        SharedPreferences prefs = store(context);
        JSONArray entries = inbox(prefs);
        boolean changed = false;
        try {
            for (int i = 0; i < entries.length(); i++) {
                JSONObject entry = entries.getJSONObject(i);
                if (entry.optBoolean("unread") && (tag == null || tag.equals(entry.optString("tag")))) {
                    entry.put("unread", false);
                    changed = true;
                }
            }
        } catch (JSONException invalid) {
            return;
        }
        if (changed) prefs.edit().putString(INBOX, entries.toString()).apply();
    }

    private static void pruneInbox(JSONArray entries, JSONArray payments) throws JSONException {
        Map<String, JSONObject> bills = new HashMap<>();
        for (int i = 0; i < payments.length(); i++) {
            JSONObject p = payments.getJSONObject(i);
            bills.put(p.getString("id"), p);
        }
        for (int i = entries.length() - 1; i >= 0; i--) {
            JSONObject entry = entries.getJSONObject(i);
            JSONObject p = bills.get(entry.getString("id"));
            LocalDate date = LocalDate.parse(entry.getString("due"));
            if (p == null || !schedule(p).dates(YearMonth.from(date)).contains(date)) {
                entries.remove(i);
                continue;
            }
            String key = schedule(p).paymentKey(date);
            entry.put("key", key);
            if (p.has("paidOff") || contains(p.getJSONArray("paid"), key)) entry.put("unread", false);
        }
    }

    // Remove stale notifications after a bill has been paid, edited or deleted.
    private static void clearChanged(Context context, JSONArray payments) throws JSONException {
        NotificationManager nm = context.getSystemService(NotificationManager.class);
        for (android.service.notification.StatusBarNotification posted : nm.getActiveNotifications()) {
            String tag = posted.getTag();
            if (tag == null) continue;
            String[] parts = tag.split("/");
            if (parts.length != 3) continue;
            LocalDate date = LocalDate.parse(parts[1]);
            YearMonth month = YearMonth.from(date);
            boolean keep = false;
            for (int i = 0; i < payments.length(); i++) {
                JSONObject p = payments.getJSONObject(i);
                if (!parts[0].equals(p.getString("id"))) continue;
                Schedule rule = schedule(p);
                android.os.Bundle extras = posted.getNotification().extras;
                keep = remindersActive(p)
                        && rule.dates(month).contains(date)
                        && title(p.getString("name")).equals(extras.getString(Notification.EXTRA_TITLE))
                        && extras.getString(Notification.EXTRA_TEXT, "").equals(
                            Schedule.message(date, Integer.parseInt(parts[2]), p.getLong("cents")))
                        && !contains(p.getJSONArray("paid"), rule.paymentKey(date))
                        && contains(p.getJSONArray("alerts"), parts[2]);
                break;
            }
            if (!keep) nm.cancel(tag, posted.getId());
        }
    }

    private static boolean contains(JSONArray list, String value) throws JSONException {
        for (int i = 0; i < list.length(); i++) {
            if (value.equals(list.getString(i))) return true;
        }
        return false;
    }

    // Keep one wakeup for the earliest outstanding reminder, including ties. Recompute
    // all dates on reboot, clock changes, payments and edits. Catch up only today.
    static synchronized void refresh(Context context) {
        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        PendingIntent alarm = PendingIntent.getBroadcast(context, 0,
                new Intent(context, ReminderReceiver.class), PendingIntent.FLAG_IMMUTABLE);
        SharedPreferences prefs = store(context);
        ZonedDateTime now = ZonedDateTime.now();
        LocalDate today = now.toLocalDate();
        Set<String> sent = new HashSet<>();
        if (today.toString().equals(prefs.getString("date", ""))) {
            sent.addAll(prefs.getStringSet("sent", Collections.emptySet()));
        }
        JSONArray delivered = inbox(prefs);
        long earliest = Long.MAX_VALUE;
        boolean canPost = allowed(context);
        try {
            JSONArray payments = new JSONArray(prefs.getString("data", "[]"));
            pruneInbox(delivered, payments);
            if (canPost) clearChanged(context, payments);
            for (int i = 0; i < payments.length(); i++) {
                JSONObject p = payments.getJSONObject(i);
                if (!remindersActive(p)) continue;
                Schedule rule = schedule(p);
                Set<String> paid = new HashSet<>();
                JSONArray months = p.getJSONArray("paid");
                for (int j = 0; j < months.length(); j++) paid.add(months.getString(j));
                JSONArray leads = p.getJSONArray("alerts");
                for (int j = 0; j < leads.length(); j++) {
                    while (true) {
                        Schedule.Alert next = rule.next(p.getString("id"), paid, leads.getInt(j),
                                LocalTime.parse(p.getString("time")), today, now.getZone(), sent);
                        if (next.when.isAfter(now)) {
                            earliest = Math.min(earliest, next.when.toInstant().toEpochMilli());
                            break;
                        }
                        if (canPost) {
                            try {
                                show(context, p, next);
                                delivered.put(new JSONObject().put("tag", next.key()).put("id", next.id)
                                        .put("key", rule.paymentKey(next.due)).put("due", next.due.toString())
                                        .put("posted", System.currentTimeMillis()).put("unread", true));
                                if (delivered.length() > MAX_DELIVERED) delivered.remove(0);
                            } catch (SecurityException denied) {
                                canPost = false;
                            }
                        }
                        if (!canPost) break;
                        sent.add(next.key());
                    }
                }
            }
        } catch (JSONException | DateTimeException ex) {
            android.util.Log.e("WIMPD", "Invalid payment schedule");
        }
        prefs.edit().putString("date", today.toString()).putStringSet("sent", sent)
                .putString(INBOX, delivered.toString()).apply();
        if (!canPost || earliest == Long.MAX_VALUE) alarms.cancel(alarm);
        else alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, earliest, alarm);
    }
}
