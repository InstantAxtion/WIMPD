package com.instantaxtion.wimpd;

import java.io.*;
import java.security.*;
import java.util.Base64;
import static java.nio.charset.StandardCharsets.*;

/** Store a versioned, checksummed snapshot in PDF comments. No PDF code is interpreted on import. */
final class BackupFile {
    private static final int LIMIT = 16 * 1024 * 1024;
    private static final int DATA_LIMIT = 2 * 1024 * 1024;
    private static final String START = "\n%WIMPD-BACKUP-1 ";
    private static final String END = "\n%END-WIMPD\n";

    private static String digest(byte[] data) {
        try {
            return Base64.getEncoder().encodeToString(MessageDigest.getInstance("SHA-256").digest(data));
        } catch (NoSuchAlgorithmException impossible) {
            throw new AssertionError(impossible);
        }
    }

    // Insert before the cross-reference table, leaving all object offsets intact.
    // Only the final startxref pointer moves. Short lines keep the comments PDF-compatible.
    static void write(byte[] pdf, String json, OutputStream out) throws IOException {
        byte[] data = json.getBytes(UTF_8);
        if (data.length > DATA_LIMIT) throw new IOException("Backup too large");
        int offset = Math.max(0, pdf.length - 1024);
        String tail = new String(pdf, offset, pdf.length - offset, ISO_8859_1);
        int label = tail.lastIndexOf("startxref");
        int eof = tail.lastIndexOf("%%EOF");
        if (label < 0 || eof < label + 9) throw new IOException("Incomplete PDF");
        int xref = Integer.parseInt(tail.substring(label + 9, eof).trim());
        if (xref <= 0 || xref >= offset + label) throw new IOException("Invalid PDF");
        byte[] header = (START + digest(data) + "\n%").getBytes(US_ASCII);
        byte[] body = Base64.getMimeEncoder(160, new byte[]{'\n','%'}).encode(data);
        int length = header.length + body.length + END.length();
        if (pdf.length + length + 16 > LIMIT) throw new IOException("PDF too large");
        out.write(pdf, 0, xref);
        out.write(header);
        out.write(body);
        out.write(END.getBytes(US_ASCII));
        out.write(pdf, xref, offset + label - xref);
        out.write(("startxref\n" + (xref + length) + "\n%%EOF\n").getBytes(US_ASCII));
    }

    static String read(InputStream in) throws IOException {
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        byte[] buf = new byte[16384];
        int count;
        while ((count = in.read(buf)) != -1) {
            if (bytes.size() + count > LIMIT) throw new IOException("PDF too large");
            bytes.write(buf, 0, count);
        }
        String pdf = bytes.toString("ISO-8859-1");
        int start = pdf.lastIndexOf(START);
        int end = pdf.lastIndexOf(END);
        if (!pdf.startsWith("%PDF-") || !pdf.trim().endsWith("%%EOF") || start < 0 ||
                end < start + START.length() + 46 || end - start > 3 * 1024 * 1024) {
            throw new IOException("Expected an original WIMPD backup");
        }
        start += START.length();
        String hash = pdf.substring(start, start + 44);
        byte[] data;
        try {
            data = Base64.getDecoder().decode(pdf.substring(start + 44, end).replace("\n%", ""));
        } catch (IllegalArgumentException invalid) {
            throw new IOException("Invalid backup", invalid);
        }
        if (data.length > DATA_LIMIT || !digest(data).equals(hash)) throw new IOException("Damaged backup");
        return new String(data, UTF_8);
    }
}
