package com.instantaxtion.wimpd;

import android.app.*;
import android.content.*;
import org.json.*;
import java.time.*;
import java.util.*;

public final class ReminderReceiver extends BroadcastReceiver {
    private static final String CHANNEL = "payment_alerts";

    static SharedPreferences store(Context context) {
        return context.getSharedPreferences("payments", Context.MODE_PRIVATE);
    }

    static void createChannel(Context context) {
        NotificationChannel channel = new NotificationChannel(CHANNEL, "Payment reminders",
                NotificationManager.IMPORTANCE_DEFAULT);
        channel.setDescription("Upcoming and same-day payment alerts");
        context.getSystemService(NotificationManager.class).createNotificationChannel(channel);
    }

    static boolean allowed(Context context) {
        NotificationManager nm = context.getSystemService(NotificationManager.class);
        NotificationChannel channel = nm.getNotificationChannel(CHANNEL);
        return nm.areNotificationsEnabled() && channel != null
                && channel.getImportance() != NotificationManager.IMPORTANCE_NONE;
    }

    @Override public void onReceive(Context context, Intent intent) {
        createChannel(context);
        refresh(context);
    }

    private static void show(Context context, JSONObject payment, Schedule.Alert alert) throws JSONException {
        Intent open = new Intent(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP)
                .putExtra("payment", alert.id).putExtra("month", YearMonth.from(alert.due).toString());
        PendingIntent tap = PendingIntent.getActivity(context, alert.key().hashCode(), open,
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification notification = new Notification.Builder(context, CHANNEL)
                .setSmallIcon(R.drawable.notification).setColor(0xff9472ed)
                .setContentTitle(payment.getString("name"))
                .setContentText(alert.message(payment.getLong("cents")))
                .setVisibility(Notification.VISIBILITY_PRIVATE)
                .setContentIntent(tap).setAutoCancel(true).setOnlyAlertOnce(true)
                .setCategory(Notification.CATEGORY_REMINDER).build();
        context.getSystemService(NotificationManager.class).notify(alert.key(), 1, notification);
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
                android.os.Bundle extras = posted.getNotification().extras;
                keep = p.getBoolean("enabled")
                        && date.equals(Schedule.due(month, p.getInt("day")))
                        && p.getString("name").equals(extras.getString(Notification.EXTRA_TITLE))
                        && extras.getString(Notification.EXTRA_TEXT, "").equals(
                            Schedule.message(date, Integer.parseInt(parts[2]), p.getLong("cents")))
                        && !contains(p.getJSONArray("paid"), month.toString())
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
        long earliest = Long.MAX_VALUE;
        boolean canPost = allowed(context);
        try {
            JSONArray payments = new JSONArray(prefs.getString("data", "[]"));
            if (canPost) clearChanged(context, payments);
            for (int i = 0; i < payments.length(); i++) {
                JSONObject p = payments.getJSONObject(i);
                if (!p.getBoolean("enabled")) continue;
                Set<String> paid = new HashSet<>();
                JSONArray months = p.getJSONArray("paid");
                for (int j = 0; j < months.length(); j++) paid.add(months.getString(j));
                JSONArray leads = p.getJSONArray("alerts");
                for (int j = 0; j < leads.length(); j++) {
                    while (true) {
                        Schedule.Alert next = Schedule.next(p.getString("id"), p.getInt("day"),
                                YearMonth.parse(p.getString("start")), paid, leads.getInt(j),
                                LocalTime.parse(p.getString("time")), today, now.getZone(), sent);
                        if (next.when.isAfter(now)) {
                            earliest = Math.min(earliest, next.when.toInstant().toEpochMilli());
                            break;
                        }
                        if (canPost) {
                            try {
                                show(context, p, next);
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
        prefs.edit().putString("date", today.toString()).putStringSet("sent", sent).apply();
        if (!canPost || earliest == Long.MAX_VALUE) alarms.cancel(alarm);
        else alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, earliest, alarm);
    }
}
