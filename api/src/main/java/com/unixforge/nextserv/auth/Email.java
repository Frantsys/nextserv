package com.unixforge.nextserv.auth;

import java.util.Locale;

final class Email {

    /**
     * Mesma regra de src/validation.ts do app, sem caracteres invisíveis e escrita para rodar em tempo linear:
     * a forma original é quadrática com uma entrada longa cheia de pontos.
     */
    static final String REGEX = "[^@\\p{Z}\\p{C}]++@[^@\\p{Z}\\p{C}][^@.\\p{Z}\\p{C}]*+\\.[^@\\p{Z}\\p{C}]++";

    static final String MESSAGE = "Informe um email válido.";

    private Email() {
    }

    static String normalize(String email) {
        return email == null ? null : email.strip().toLowerCase(Locale.ROOT);
    }

}
