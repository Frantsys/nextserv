package com.unixforge.nextserv.auth.validation;

import java.util.Locale;

public final class Email {

    /**
     * Mesma regra de src/validation.ts do app, sem caracteres invisíveis, sem os que dariam
     * outro destinatário ao email (como em {@code x<vitima@y.com>}) e escrita para rodar em tempo linear:
     * a forma original é quadrática com uma entrada longa cheia de pontos.
     */
    public static final String REGEX = "[^@<>()\\[\\],;:\"\\\\\\p{Z}\\p{C}]++@[^@<>()\\[\\],;:\"\\\\\\p{Z}\\p{C}][^@.<>()\\[\\],;:\"\\\\\\p{Z}\\p{C}]*+\\.[^@<>()\\[\\],;:\"\\\\\\p{Z}\\p{C}]++";

    public static final String MESSAGE = "Informe um email válido.";

    private Email() {
    }

    public static String normalize(String email) {
        return email == null ? null : trim(email).toLowerCase(Locale.ROOT);
    }

    /** O trim() do JavaScript, que o app usa: ao contrário do strip(), remove também U+00A0 e U+FEFF. */
    public static String trim(String text) {
        int start = 0;
        int end = text.length();
        while (start < end && isBlank(text.charAt(start))) {
            start++;
        }
        while (end > start && isBlank(text.charAt(end - 1))) {
            end--;
        }

        return text.substring(start, end);
    }

    private static boolean isBlank(char c) {
        return Character.isWhitespace(c) || Character.isSpaceChar(c) || c == '\uFEFF';
    }

}
