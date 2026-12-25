package com.unixforge.nextserv.auth.dto;

import com.unixforge.nextserv.auth.validation.Email;
import com.unixforge.nextserv.auth.validation.MaxUtf8Bytes;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ResetPasswordRequest(

        @NotNull(message = Email.MESSAGE)
        @Pattern(regexp = Email.REGEX, message = Email.MESSAGE)
        String email,

        @NotNull(message = ResetPasswordRequest.INVALID_CODE)
        @Pattern(regexp = "\\d{8}", message = ResetPasswordRequest.INVALID_CODE)
        String code,

        // As regras de RegisterRequest
        @NotNull(message = "A senha deve ter pelo menos 6 caracteres.")
        @Size(min = 6, message = "A senha deve ter pelo menos 6 caracteres.")
        @MaxUtf8Bytes(value = RegisterRequest.MAX_PASSWORD_BYTES, message = "A senha é longa demais: o limite é de 72 bytes.")
        String password
) {

    public static final String INVALID_CODE = "Código inválido ou expirado.";

    public ResetPasswordRequest {
        email = Email.normalize(email);
    }

    // Sem o código e a senha
    @Override
    public String toString() {
        return "ResetPasswordRequest[email=" + email + "]";
    }

}
