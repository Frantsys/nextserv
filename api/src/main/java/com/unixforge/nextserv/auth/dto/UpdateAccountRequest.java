package com.unixforge.nextserv.auth.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import com.unixforge.nextserv.auth.validation.Email;

/** O campo nulo ou ausente não muda. Em {@code phone} e {@code district}, o texto vazio apaga. */
public record UpdateAccountRequest(

        // As regras de RegisterRequest
        @Size(min = 3, message = "O nome de usuário deve ter pelo menos 3 caracteres.")
        @Size(max = 100, message = "O nome de usuário deve ter no máximo 100 caracteres.")
        @Pattern(regexp = "[^\\p{Cc}\\p{Cs}]*", message = "O nome de usuário tem caracteres inválidos.")
        String username,

        @Pattern(regexp = "([0-9]{10,11})?", message = "Informe o telefone com DDD.")
        String phone,

        @Size(max = 100, message = "O bairro deve ter no máximo 100 caracteres.")
        @Pattern(regexp = "[^\\p{Cc}\\p{Cs}]*", message = "O bairro tem caracteres inválidos.")
        String district,

        @JsonProperty("reminder_email")
        Boolean reminderEmail
) {

    public UpdateAccountRequest {
        username = username == null ? null : Email.trim(username);
        phone = phone == null ? null : phone.replaceAll("[ ()-]", "");
        district = district == null ? null : district.strip();
    }

}
