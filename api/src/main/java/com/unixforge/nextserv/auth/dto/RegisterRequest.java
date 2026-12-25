package com.unixforge.nextserv.auth.dto;

import com.unixforge.nextserv.auth.validation.Email;
import com.unixforge.nextserv.auth.validation.MaxUtf8Bytes;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegisterRequest(

        @NotNull(message = "O nome de usuário deve ter pelo menos 3 caracteres.")
        @Size(min = 3, message = "O nome de usuário deve ter pelo menos 3 caracteres.")
        @Size(max = 100, message = "O nome de usuário deve ter no máximo 100 caracteres.")
        // O PostgreSQL não grava o caractere nulo nem surrogates soltos
        @Pattern(regexp = "[^\\p{Cc}\\p{Cs}]*", message = "O nome de usuário tem caracteres inválidos.")
        String username,

        @NotNull(message = Email.MESSAGE)
        @Pattern(regexp = Email.REGEX, message = Email.MESSAGE)
        @Size(max = 254, message = "O email deve ter no máximo 254 caracteres.")
        String email,

        @NotNull(message = "A senha deve ter pelo menos 6 caracteres.")
        @Size(min = 6, message = "A senha deve ter pelo menos 6 caracteres.")
        @MaxUtf8Bytes(value = RegisterRequest.MAX_PASSWORD_BYTES, message = "A senha é longa demais: o limite é de 72 bytes.")
        String password
) {

    /** O BCrypt ignora o que passa disso. */
    public static final int MAX_PASSWORD_BYTES = 72;

    public RegisterRequest {
        username = username == null ? null : Email.trim(username);
        email = Email.normalize(email);
    }

    // Sem a senha
    @Override
    public String toString() {
        return "RegisterRequest[username=" + username + ", email=" + email + "]";
    }

}
