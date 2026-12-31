package com.instantaxtion.wimpd;

import java.text.NumberFormat;
import java.math.BigDecimal;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;

final class Schedule {
    static LocalDate due(YearMonth month, int day) {
        return month.atDay(Math.min(day, month.lengthOfMonth()));
    }

    final String frequency;
    final YearMonth start;
    final int day;

    Schedule(String frequency, YearMonth start, int day) {
        this.frequency = frequency;
        this.start = start;
        this.day = day;
    }

    // Existing monthly records store paid status by month. A biweekly bill
    // can occur three times in one month, so it needs the complete date.
    String paymentKey(LocalDate date) {
        return frequency.equals("biweekly") ? date.toString() : YearMonth.from(date).toString();
    }

    List<LocalDate> dates(YearMonth month) {
        if (month.isBefore(start)) return Collections.emptyList();
        if (frequency.equals("yearly") && month.getMonth() != start.getMonth()) {
            return Collections.emptyList();
        }
        if (!frequency.equals("biweekly")) return Collections.singletonList(due(month, day));
        long delta = due(start, day).toEpochDay() - month.atDay(1).toEpochDay();
        int first = month.equals(start) ? day : 1 + (int) Math.floorMod(delta, 14L);
        List<LocalDate> result = new ArrayList<>(3);
        for (int d = first; d <= month.lengthOfMonth(); d += 14) result.add(month.atDay(d));
        return result;
    }

    static final class Alert {
        final String id;
        final LocalDate due;
        final ZonedDateTime when;
        final int lead;

        Alert(String id, LocalDate due, ZonedDateTime when, int lead) {
            this.id = id;
            this.due = due;
            this.when = when;
            this.lead = lead;
        }

        String key() {
            return id + "/" + due + "/" + lead;
        }

        String message(long cents) {
            return Schedule.message(due, lead, cents);
        }
    }

    static String message(LocalDate due, int lead, long cents) {
        String relative = lead == 0 ? "today" : lead == 1 ? "tomorrow" : "in " + lead + " days";
        String date = due.format(DateTimeFormatter.ofPattern("MMM d", Locale.US));
        String amount = NumberFormat.getCurrencyInstance(Locale.US).format(BigDecimal.valueOf(cents, 2));
        return amount + " due " + relative + " · " + date;
    }

    // Start from the due month, not the alert month. Leads can cross a year boundary.
    Alert next(String id, Set<String> paid, int lead,
                      LocalTime time, LocalDate today, ZoneId zone, Set<String> sent) {
        YearMonth month = YearMonth.from(today.plusDays(lead));
        if (month.isBefore(start)) month = start;
        while (true) {
            for (LocalDate due : dates(month)) {
                LocalDate date = due.minusDays(lead);
                if (date.isBefore(today) || paid.contains(paymentKey(due))) continue;
                Alert a = new Alert(id, due, date.atTime(time).atZone(zone), lead);
                if (!sent.contains(a.key())) return a;
            }
            month = month.plusMonths(1);
        }
    }
}
