package com.unixforge.nextserv.schedule.dto;

import com.unixforge.nextserv.shared.validation.FreeText;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

// BigDecimal: em um Integer, o Jackson cortaria 5.9 para 5 em vez de recusar
public record RatingRequest(

        @NotNull(message = "Informe a nota")
        @Digits(integer = 1, fraction = 0, message = "Deve ser um número inteiro de 1 a 5")
        @Min(value = 1, message = "Deve ser um número inteiro de 1 a 5")
        @Max(value = 5, message = "Deve ser um número inteiro de 1 a 5")
        BigDecimal stars,

        // Opcional
        @Pattern(regexp = FreeText.PATTERN, message = "O comentário tem caracteres inválidos.")
        @Size(max = 500, message = "O comentário deve ter no máximo 500 caracteres.")
        String comment
) {

    public RatingRequest {
        comment = FreeText.clean(comment);
    }

}
