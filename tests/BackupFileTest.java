package com.instantaxtion.wimpd;

import java.io.*;
import java.nio.charset.StandardCharsets;

public final class BackupFileTest {
    private static byte[] bytes(String s) { return s.getBytes(StandardCharsets.ISO_8859_1); }

    private static void reject(String data) throws IOException {
        try {
            BackupFile.read(new ByteArrayInputStream(bytes(data)));
            throw new AssertionError("Accepted an invalid backup");
        } catch (IOException expected) {
            // An unrelated file or a damaged backup must never reach the restore screen.
        }
    }

    public static void main(String[] args) throws Exception {
        String objects = "%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n";
        int second = objects.length();
        objects += "2 0 obj\n<< /Type /Pages /Count 0 /Kids [] >>\nendobj\n";
        String table = "xref\n0 3\n0000000000 65535 f \n0000000009 00000 n \n"
                + String.format(java.util.Locale.US, "%010d 00000 n \n", second)
                + "trailer\n<< /Size 3 /Root 1 0 R >>\nstartxref\n";
        String original = objects + table + objects.length() + "\n%%EOF\n";
        String json = "{\"name\":\"" + "Café 💜 水 ".repeat(2000) + "\"}";
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        BackupFile.write(bytes(original), json, out);
        if (!json.equals(BackupFile.read(new ByteArrayInputStream(out.toByteArray())))) {
            throw new AssertionError("Data changed after round trip");
        }
        String pdf = out.toString("ISO-8859-1");
        int offset = Integer.parseInt(pdf.substring(pdf.lastIndexOf("startxref") + 9, pdf.lastIndexOf("%%EOF")).trim());
        if (!pdf.startsWith(objects) || !pdf.startsWith(table, offset)) {
            throw new AssertionError("Incorrect PDF object offsets");
        }
        int change = pdf.indexOf("%WIMPD-BACKUP-1") + 80;
        reject(pdf.substring(0, change) + (pdf.charAt(change)=='A'?'B':'A') + pdf.substring(change+1));
        reject(original);
        reject(pdf.substring(0, pdf.length()-12));
        reject("Not a PDF");
        System.out.println("PDF offsets, Unicode backup round trip and rejection checks passed");
    }
}
