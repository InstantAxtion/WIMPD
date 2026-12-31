package com.instantaxtion.wimpd;

import java.time.*;
import java.util.*;

public final class ScheduleTest {
    private static final ZoneId ZONE = ZoneId.of("America/New_York");
    private static int checks;

    private static void equal(Object expected, Object actual) {
        if (!expected.equals(actual)) throw new AssertionError(expected + " != " + actual);
        checks++;
    }

    private static Schedule.Alert next(String today, int day, int offset, Set<String> paid, Set<String> sent) {
        return new Schedule("monthly", YearMonth.of(2024, 1), day).next("phone", paid, offset,
                LocalTime.of(9, 0), LocalDate.parse(today), ZONE, sent);
    }

    public static void main(String[] args) {
        equal(LocalDate.of(2024,2,29), Schedule.due(YearMonth.of(2024,2),31));
        equal(LocalDate.of(2025,2,28), Schedule.due(YearMonth.of(2025,2),29));
        equal(LocalDate.of(2025,4,30), Schedule.due(YearMonth.of(2025,4),31));
        equal(LocalDate.of(2025,5,31), Schedule.due(YearMonth.of(2025,5),31));

        Schedule deferred = new Schedule("monthly", YearMonth.of(2027,5), 1);
        equal(List.of(), deferred.dates(YearMonth.of(2027,4)));
        Schedule.Alert first = deferred.next("loan", Set.of(), 3, LocalTime.of(9,0),
                LocalDate.of(2026,12,30), ZONE, Set.of());
        equal(LocalDate.of(2027,5,1), first.due);
        equal(LocalDate.of(2027,4,28), first.when.toLocalDate());

        Schedule.Alert early = next("2025-12-25",1,7,Set.of(),Set.of());
        equal("2025-12-25",early.when.toLocalDate().toString());
        equal("2026-01-01",early.due.toString());
        equal("$65.98 due in 7 days · Jan 1",early.message(6598));
        equal("2026-02-01", next("2025-12-25",1,7,Set.of(),Set.of(early.key())).due.toString());
        equal("2026-02-01", next("2025-12-26",1,7,Set.of(),Set.of()).due.toString());
        equal("2026-02-01", next("2025-12-25",1,7,Set.of("2026-01"),Set.of()).due.toString());
        equal("$65.98 due in 3 days · Jan 1", next("2025-12-29",1,3,Set.of(),Set.of()).message(6598));
        equal("$65.98 due tomorrow · Jan 1", next("2025-12-31",1,1,Set.of(),Set.of()).message(6598));
        equal("$65.98 due today · Jan 1", next("2026-01-01",1,0,Set.of(),Set.of()).message(6598));
        equal("2024-01-01", next("2023-03-01",1,0,Set.of(),Set.of()).due.toString());
        equal("2025-03-09T09:00-04:00[America/New_York]",next("2025-03-06",12,3,Set.of(),Set.of()).when.toString());
        equal("2025-11-02T09:00-05:00[America/New_York]",next("2025-10-29",5,3,Set.of(),Set.of()).when.toString());

        Schedule annual = new Schedule("yearly", YearMonth.of(2024, 2), 29);
        equal(List.of(),annual.dates(YearMonth.of(2024,3)));
        equal(List.of(LocalDate.of(2025,2,28)),annual.dates(YearMonth.of(2025,2)));
        equal(List.of(LocalDate.of(2028,2,29)),annual.dates(YearMonth.of(2028,2)));
        equal(LocalDate.of(2027,2,28),annual.next("plan",Set.of("2026-02"),90,
                LocalTime.NOON, LocalDate.of(2025,11,1),ZONE,Set.of()).due);
        Schedule fortnight = new Schedule("biweekly", YearMonth.of(2025,12),18);
        equal(List.of(LocalDate.of(2025,12,18)),fortnight.dates(YearMonth.of(2025,12)));
        equal(List.of(LocalDate.of(2026,1,1),LocalDate.of(2026,1,15),LocalDate.of(2026,1,29)),
                fortnight.dates(YearMonth.of(2026,1)));
        equal(LocalDate.of(2026,1,15),fortnight.next("loan", Set.of("2026-01-01"),7,
                LocalTime.NOON,LocalDate.of(2025,12,24),ZONE,Set.of()).due);
        for(int i=0;i<800;i++){
            LocalDate now=LocalDate.of(2025,12,1).plusDays(i);
            LocalDate scan=LocalDate.of(2025,12,18);
            int lead=i%91;
            while(scan.isBefore(now.plusDays(lead))) scan=scan.plusDays(14);
            Schedule.Alert a=fortnight.next("loan",Set.of(),lead,LocalTime.NOON,now,ZONE,Set.of());
            equal(scan,a.due);
            equal(scan.minusDays(lead),a.when.toLocalDate());
        }

        // Compare the scheduler with a daily scan independent of its month selection.
        for (int i=0; i<800; i++) {
            LocalDate now = LocalDate.of(2024,1,1).plusDays(i);
            for (int day : new int[]{1,14,28,29,30,31}) {
                for (int lead : new int[]{0,1,3,7,30,45,90}) {
                    LocalDate scan = now.plusDays(lead);
                    while (scan.getDayOfMonth()!=Math.min(day,scan.lengthOfMonth())) scan=scan.plusDays(1);
                    Schedule.Alert a = next(now.toString(),day,lead,Set.of(),Set.of());
                    equal(scan,a.due);
                    equal(scan.minusDays(lead),a.when.toLocalDate());
                }
            }
        }
        System.out.println(checks+" schedule checks passed");
    }
}
