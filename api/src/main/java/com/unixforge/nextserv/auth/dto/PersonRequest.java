package com.unixforge.nextserv.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record PersonRequest(

        @NotBlank(message = "Informe o nome.")
        @Size(max = 100, message = "O nome deve ter no máximo 100 caracteres.")
        // O PostgreSQL não grava o caractere nulo nem surrogates soltos
        @Pattern(regexp = "[^\\p{Cc}\\p{Cs}]*", message = "O nome tem caracteres inválidos.")
        String name,

        @NotNull(message = "Informe o parentesco.")
        @Pattern(regexp = "child|spouse|parent|sibling|grandparent|other", message = "Informe o parentesco.")
        String relationship
) {

    public PersonRequest {
        name = name == null ? null : name.strip();
    }

}
