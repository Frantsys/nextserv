package com.unixforge.nextserv.auth;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

record LoginRequest(

        @NotNull(message = Email.MESSAGE)
        @Pattern(regexp = Email.REGEX, message = Email.MESSAGE)
        String email,

        @NotEmpty(message = "Informe a senha.")
        String password
) {

    LoginRequest {
        email = Email.normalize(email);
    }

    // Sem a senha
    @Override
    public String toString() {
        return "LoginRequest[email=" + email + "]";
    }

}
