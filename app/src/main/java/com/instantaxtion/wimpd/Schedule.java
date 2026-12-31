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
    static Alert next(String id, int day, YearMonth start, Set<String> paid, int lead,
                      LocalTime time, LocalDate today, ZoneId zone, Set<String> sent) {
        YearMonth month = YearMonth.from(today.plusDays(lead));
        if (month.isBefore(start)) month = start;
        while (true) {
            LocalDate due = due(month, day);
            LocalDate date = due.minusDays(lead);
            if (!date.isBefore(today) && !paid.contains(month.toString())) {
                Alert a = new Alert(id, due, date.atTime(time).atZone(zone), lead);
                if (!sent.contains(a.key())) return a;
            }
            month = month.plusMonths(1);
        }
    }
}
