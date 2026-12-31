package com.instantaxtion.wimpd;

import android.content.res.Resources;
import android.graphics.*;
import android.graphics.pdf.PdfDocument;
import android.text.*;
import org.json.*;
import java.io.*;
import java.math.BigDecimal;
import java.text.NumberFormat;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;

/** Draw searchable, paginated statements with the same billing rules used for notifications. */
final class BackupReport {
    private static final int WIDTH = 612, HEIGHT = 792, BOTTOM = 735;
    private static final int INK = 0xff41142d, BERRY = 0xffb1324a, MUTED = 0xff69525a;
    private static final int CREAM = 0xffffdfb2, RULE = 0xffeddade;
    private static final DateTimeFormatter DATE = format("MMM d, uuuu"), TIME = format("h:mm a");

    private static DateTimeFormatter format(String pattern) {
        return DateTimeFormatter.ofPattern(pattern, Locale.US);
    }

    static void write(BackupData data, OutputStream out, Resources resources) throws IOException, JSONException {
        BackupReport report = new BackupReport(data, resources);
        PdfDocument doc = new PdfDocument();
        ByteArrayOutputStream pdf = new ByteArrayOutputStream();
        try {
            report.render(doc);
            doc.writeTo(pdf);
        } finally {
            if (report.page != null) doc.finishPage(report.page);
            doc.close();
        }
        BackupFile.write(pdf.toByteArray(), data.json, out);
    }

    private final BackupData data;
    private final Bitmap logo;
    private final ZonedDateTime saved;
    private final Paint brush = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final NumberFormat currency = NumberFormat.getCurrencyInstance(Locale.US);
    private PdfDocument document;
    private PdfDocument.Page page;
    private int number, y;
    private Canvas canvas;

    private BackupReport(BackupData data, Resources resources) {
        this.data = data;
        // Keep the original resolution for printing, independent of the phone's screen density.
        BitmapFactory.Options options = new BitmapFactory.Options();
        options.inScaled = false;
        logo = BitmapFactory.decodeResource(resources, R.drawable.launcher_symbol, options);
        saved = Instant.ofEpochMilli(data.saved).atZone(ZoneId.systemDefault());
    }

    private static final class Bill {
        final JSONObject payment;
        final String name, schedule, reminders;
        final int color;
        final LocalDate next;
        final List<LocalDate> history = new ArrayList<>();
        final List<String> undated = new ArrayList<>();

        Bill(JSONObject p) throws JSONException {
            payment = p;
            name = p.getString("name");
            color = Color.parseColor(p.getString("color"));
            Schedule rule = new Schedule(p.optString("frequency", "monthly"),
                    YearMonth.parse(p.getString("start")), p.getInt("day"));
            String repeat = rule.frequency.equals("biweekly") ? "Every 2 weeks" :
                    rule.frequency.equals("yearly") ? "Yearly" : "Monthly on day " + rule.day;
            schedule = repeat + "   •   From " + Schedule.due(rule.start, rule.day).format(DATE)
                    + (p.optBoolean("autopay") ? "   •   Autopay" : "");
            Set<String> paid = new HashSet<>();
            JSONArray keys = p.getJSONArray("paid");
            JSONObject dates = p.optJSONObject("paidAt");
            for (int i = 0; i < keys.length(); i++) {
                String key = keys.getString(i);
                paid.add(key);
                if (dates != null && dates.has(key)) {
                    history.add(LocalDate.parse(dates.getJSONObject(key).getString("date")));
                } else {
                    undated.add(key);
                }
            }
            history.sort(Collections.reverseOrder());
            undated.sort(Collections.reverseOrder());
            next = p.has("paidOff") ? null : firstUnpaid(rule, paid);
            if (next == null) {
                reminders = "Paid off in full   •   Schedule and reminders stopped";
            } else if (!p.getBoolean("enabled")) {
                reminders = "Reminders off";
            } else {
                List<String> leads = new ArrayList<>();
                JSONArray alerts = p.getJSONArray("alerts");
                for (int i = 0; i < alerts.length(); i++) {
                    int days = alerts.getInt(i);
                    leads.add(days == 0 ? "on the due date" : days == 1 ? "1 day before" : days + " days before");
                }
                reminders = LocalTime.parse(p.getString("time")).format(TIME) + "   •   " + String.join(", ", leads);
            }
        }

        private static LocalDate firstUnpaid(Schedule rule, Set<String> paid) {
            for (YearMonth m = rule.start;; m = m.plusMonths(rule.frequency.equals("yearly") ? 12 : 1)) {
                for (LocalDate d : rule.dates(m)) if (!paid.contains(rule.paymentKey(d))) return d;
            }
        }
    }

    private void render(PdfDocument doc) throws JSONException {
        document = doc;
        List<Bill> bills = new ArrayList<>();
        Map<String, Bill> byId = new HashMap<>();
        for (int i = 0; i < data.payments.length(); i++) {
            Bill b = new Bill(data.payments.getJSONObject(i));
            bills.add(b);
            byId.put(b.payment.getString("id"), b);
        }
        bills.sort(Comparator.comparing(b -> b.next, Comparator.nullsLast(Comparator.naturalOrder())));
        newPage();
        section("Payment schedule", "NEXT PAYMENT OR STATUS");
        for (Bill bill : bills) drawBill(bill);
        if (data.paidCount > 0) {
            section("Paid history", "PAYMENT DATES BY BILL");
            for (Bill bill : bills) {
                // Bound each block so even years of biweekly payments paginate cleanly.
                for (int i = 0; i < bill.history.size(); i += 24) {
                    List<String> dates = new ArrayList<>();
                    for (int j = i; j < Math.min(i + 24, bill.history.size()); j++) {
                        dates.add(bill.history.get(j).format(DATE));
                    }
                    note(bill, String.join("    /    ", dates), "Paid history");
                }
                for (int i = 0; i < bill.undated.size(); i += 24) {
                    List<String> keys = bill.undated.subList(i, Math.min(i + 24, bill.undated.size()));
                    note(bill, "Payment date not recorded for installments " + String.join(", ", keys), "Paid history");
                }
            }
        }
        if (data.inbox.length() > 0) {
            section("Reminder inbox", "MOST RECENT FIRST");
            for (int i = data.inbox.length() - 1; i >= 0; i--) {
                JSONObject row = data.inbox.getJSONObject(i);
                ZonedDateTime received = Instant.ofEpochMilli(row.getLong("posted")).atZone(saved.getZone());
                note(byId.get(row.getString("id")), received.format(format("MMM d, uuuu 'at' h:mm a")) +
                        "    /    Due " + LocalDate.parse(row.getString("due")).format(DATE) +
                        (row.getBoolean("unread") ? "    /    Unread" : "    /    Read"), "Reminder inbox");
            }
        }
        doc.finishPage(page);
        page = null;
    }

    private void newPage() {
        if (page != null) document.finishPage(page);
        page = document.startPage(new PdfDocument.PageInfo.Builder(WIDTH, HEIGHT, ++number).create());
        canvas = page.getCanvas();
        canvas.drawColor(Color.WHITE);
        boolean first = number == 1;
        int bottom = first ? 163 : 92;
        box(30, 26, 582, bottom, 18, INK);
        canvas.save();
        Path clip = new Path();
        clip.addRoundRect(30, 26, 582, bottom, 18, 18, Path.Direction.CW);
        canvas.clipPath(clip);
        brush.setStyle(Paint.Style.STROKE);
        brush.setStrokeWidth(.65f);
        brush.setColor(0xff90344a);
        for (int i = 0; i < 17; i++) canvas.drawCircle(344, 15, 36 + i * 4, brush);
        brush.setStyle(Paint.Style.FILL);
        canvas.restore();
        int top = first ? 48 : 42;
        // Only the center of the adaptive launcher layer contains the calendar.
        canvas.drawBitmap(logo, null, new Rect(30, top - 22, 110, top + 58), brush);
        label("WIMPD", 102, top + 26, 23, Color.WHITE, true);
        if (first) label("When Is My Next Payment Due?", 51, 98, 11, CREAM, false);
        right(saved.format(DATE), 560, top + 13, 14, Color.WHITE);
        right("Saved at " + saved.format(TIME), 560, top + 31, 10, CREAM);
        if (first) {
            box(51, 114, 560, 115, 0, 0xff854058);
            label(data.payments.length() + (data.payments.length()==1?" payment":" payments"), 51, 143, 12, Color.WHITE, true);
            label(data.reminders + " with reminders", 215, 143, 12, Color.WHITE, true);
            right(data.paidCount + " marked paid", 560, 143, 12, Color.WHITE);
        }
        y = bottom + 20;
        box(32, 747, 580, 748, 0, RULE);
        label("PRIVATE", 32, 766, 9, BERRY, true);
        label("Restore this original PDF from Settings in WIMPD.", 93, 766, 9, MUTED, false);
        right("PAGE  " + number, 580, 766, 9, MUTED);
    }

    private void section(String title, String caption) {
        if (y + 152 > BOTTOM) newPage();
        label(title, 32, y + 19, 18, INK, true);
        right(caption, 580, y + 18, 9, BERRY);
        y += 34;
    }

    private void drawBill(Bill b) throws JSONException {
        StaticLayout name = layout(b.name, 299, 14, INK, true);
        StaticLayout reminders = layout(b.reminders, 423, 10, MUTED, false);
        int height = Math.max(82, 47 + name.getHeight() + reminders.getHeight());
        if (y + height > BOTTOM) {
            newPage();
            section("Payment schedule", "NEXT PAYMENT OR STATUS");
        }
        box(31, y, 581, y + height, 12, 0xfffff6f1);
        box(40, y + 8, 119, y + height - 8, 9, blend(b.color));
        box(40, y + 8, 45, y + height - 8, 3, b.color);
        int mid = y + height / 2;
        if (b.next == null) {
            center("PAID OFF", 81, mid + 4, 11);
        } else {
            center(b.next.format(format("MMM")).toUpperCase(Locale.US), 81, mid - 14, 10);
            center(Integer.toString(b.next.getDayOfMonth()), 81, mid + 9, 22);
            center(Integer.toString(b.next.getYear()), 81, mid + 23, 9);
        }
        draw(name, 133, y + 12);
        right(currency.format(BigDecimal.valueOf(b.payment.getLong("cents"), 2)), 564, y + 26, 13, INK);
        label(b.schedule, 133, y + 29 + name.getHeight(), 10.5f, BERRY, true);
        draw(reminders, 133, y + 35 + name.getHeight());
        y += height + 9;
    }

    private void note(Bill b, String description, String heading) {
        StaticLayout title = layout(b.name, 515, 12, INK, true);
        StaticLayout detail = layout(description, 515, 10.5f, MUTED, false);
        int height = title.getHeight() + detail.getHeight() + 24;
        if (y + height > BOTTOM) {
            newPage();
            section(heading, "CONTINUED");
        }
        box(32, y + 8, 38, y + height - 10, 3, b.color);
        draw(title, 50, y + 6);
        draw(detail, 50, y + 10 + title.getHeight());
        y += height;
        box(32, y - 1, 580, y, 0, RULE);
    }

    private static int blend(int color) {
        return Color.rgb((510 + Color.red(color))/3, (510 + Color.green(color))/3, (510 + Color.blue(color))/3);
    }

    private void box(float l, float t, float r, float b, float radius, int color) {
        brush.setColor(color);
        canvas.drawRoundRect(l, t, r, b, radius, radius, brush);
    }

    private static TextPaint pen(float size, int color, boolean bold) {
        TextPaint p = new TextPaint(Paint.ANTI_ALIAS_FLAG | Paint.SUBPIXEL_TEXT_FLAG);
        p.setTextSize(size);
        p.setColor(color);
        p.setTypeface(bold ? Typeface.DEFAULT_BOLD : Typeface.DEFAULT);
        return p;
    }

    private static StaticLayout layout(String text, int width, float size, int color, boolean bold) {
        return StaticLayout.Builder.obtain(text, 0, text.length(), pen(size, color, bold), width)
                .setIncludePad(false).setLineSpacing(2, 1).build();
    }

    private void draw(StaticLayout text, float x, float top) {
        canvas.save();
        canvas.translate(x, top);
        text.draw(canvas);
        canvas.restore();
    }

    private void label(String value, int x, int baseline, float size, int color, boolean bold) {
        canvas.drawText(value, x, baseline, pen(size, color, bold));
    }

    private void right(String value, int x, int baseline, int size, int color) {
        TextPaint p = pen(size, color, true);
        p.setTextAlign(Paint.Align.RIGHT);
        canvas.drawText(value, x, baseline, p);
    }

    private void center(String value, int x, int baseline, int size) {
        TextPaint p = pen(size, INK, true);
        p.setTextAlign(Paint.Align.CENTER);
        canvas.drawText(value, x, baseline, p);
    }
}
