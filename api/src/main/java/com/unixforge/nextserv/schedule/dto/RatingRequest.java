package com.unixforge.nextserv.schedule.dto;

import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

// BigDecimal: em um Integer, o Jackson cortaria 5.9 para 5 em vez de recusar
public record RatingRequest(

        @NotNull(message = "Informe a nota")
        @Digits(integer = 1, fraction = 0, message = "Deve ser um número inteiro de 1 a 5")
        @Min(value = 1, message = "Deve ser um número inteiro de 1 a 5")
        @Max(value = 5, message = "Deve ser um número inteiro de 1 a 5")
        BigDecimal stars
) {}
