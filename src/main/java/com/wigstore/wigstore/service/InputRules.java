package com.wigstore.wigstore.service;

import java.util.regex.Pattern;

// One place for the "is this a sensible name / email / phone / password" rules,
// so sign-up, checkout, settings and the update list all agree.
public final class InputRules {

    // something@something.something  (the part after the last dot needs 2+ letters)
    private static final Pattern EMAIL = Pattern.compile(
            "^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\\.[A-Za-z0-9-]+)*\\.[A-Za-z]{2,}$");

    // letters only, with single spaces, hyphens or apostrophes between parts
    // (so "Mary-Ann" and "O'Brien" work, but "John2" does not)
    private static final Pattern NAME = Pattern.compile("^\\p{L}+([ '\\-]\\p{L}+)*$");

    public static final int PASSWORD_MIN = 8;
    public static final int PASSWORD_MAX = 18;

    private InputRules() {}

    public static String email(String raw) {
        String e = raw == null ? "" : raw.trim();
        if (e.length() > 254 || !EMAIL.matcher(e).matches()) {
            throw new IllegalArgumentException(
                    "Please enter a valid email address, like name@gmail.com");
        }
        return e;
    }

    // Accepts spaces, dashes, brackets and a leading +, needs 9 to 15 digits.
    // Returns ONE standard form (no spaces; Zambian +260 / 260 numbers start with 0),
    // so "097 1234567" and "+260 97 1234567" count as the same number.
    public static String phone(String raw) {
        String p = raw == null ? "" : raw.trim();
        String clean = p.replaceAll("[\\s\\-().]", "");
        if (!clean.matches("^\\+?[0-9]{9,15}$")) {
            throw new IllegalArgumentException(
                    "Please enter a valid phone number, like 097 1234567");
        }
        if (clean.startsWith("+0")) {   // "+0971234567" would dodge the unique-phone check
            throw new IllegalArgumentException(
                    "Please enter a valid phone number, like 097 1234567");
        }
        if (clean.startsWith("+260")) {
            clean = "0" + clean.substring(4);
        } else if (clean.startsWith("260") && clean.length() == 12) {
            clean = "0" + clean.substring(3);
        }
        return clean;
    }

    public static String name(String raw) {
        String n = raw == null ? "" : raw.trim().replaceAll("\\s+", " ");
        if (n.length() < 2 || n.length() > 60 || !NAME.matcher(n).matches()) {
            throw new IllegalArgumentException(
                    "Your name can only have letters (spaces, hyphens and apostrophes are fine)");
        }
        return n;
    }

    // exactly 8 to 18 characters
    public static String password(String raw) {
        if (raw == null || raw.length() < PASSWORD_MIN || raw.length() > PASSWORD_MAX) {
            throw new IllegalArgumentException(
                    "Password must be between " + PASSWORD_MIN + " and " + PASSWORD_MAX + " characters");
        }
        return raw;
    }
}
