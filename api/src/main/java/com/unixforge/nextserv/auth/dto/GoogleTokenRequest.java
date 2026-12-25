package com.unixforge.nextserv.auth.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotNull;

public record GoogleTokenRequest(

        @NotNull(message = "Informe o código.")
        String code,

        @NotNull(message = "Informe o code_verifier.")
        @JsonProperty("code_verifier")
        String codeVerifier
) {

    // Sem o código e o segredo do PKCE
    @Override
    public String toString() {
        return "GoogleTokenRequest[]";
    }

}
