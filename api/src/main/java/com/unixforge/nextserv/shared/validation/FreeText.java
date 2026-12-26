package com.unixforge.nextserv.shared.validation;

/** Texto livre, que aceita quebra de linha. */
public final class FreeText {

    /** Sem os caracteres que o PostgreSQL não grava nem os de controle. */
    public static final String PATTERN = "[\\n[^\\p{Cc}\\p{Cs}]]*+";

    private FreeText() {}

    /** Nulo se não sobra nada para ler. */
    public static String clean(String text) {
        if (text == null) {
            return null;
        }
        String clean = text.replace("\r\n", "\n").strip();
        return clean.isEmpty() ? null : clean;
    }

}
