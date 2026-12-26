package com.unixforge.nextserv.establishment.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.unixforge.nextserv.establishment.model.Address;
import com.unixforge.nextserv.establishment.model.WeeklyPeriod;
import com.unixforge.nextserv.shared.validation.FreeText;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

// Os inteiros são BigDecimal: em um Integer, o Jackson cortaria 5.9 para 5 em vez de recusar
public record MyEstablishmentRequest(

        @NotNull(message = "Informe um nome válido.")
        @Pattern(regexp = TEXT, message = "Informe um nome válido.")
        @Size(max = 120, message = "O nome deve ter no máximo 120 caracteres.")
        String displayName,

        @NotNull(message = "Informe uma categoria válida.")
        @Pattern(regexp = TEXT, message = "Informe uma categoria válida.")
        @Size(max = 60, message = "A categoria deve ter no máximo 60 caracteres.")
        String category,

        // Opcional. Só os dígitos, com o DDD
        @Pattern(regexp = "[0-9]{10,11}", message = "Informe o telefone com DDD.")
        String phone,

        @Pattern(regexp = FreeText.PATTERN, message = "A descrição tem caracteres inválidos.")
        @Size(max = 500, message = "A descrição deve ter no máximo 500 caracteres.")
        String description,

        @NotNull(message = "Informe o endereço.")
        @Valid
        AddressRequest address,

        @NotNull(message = "Informe a localização.")
        @DecimalMin(value = "-90", message = "A latitude deve estar entre -90 e 90.")
        @DecimalMax(value = "90", message = "A latitude deve estar entre -90 e 90.")
        Double latitude,

        @NotNull(message = "Informe a localização.")
        @DecimalMin(value = "-180", message = "A longitude deve estar entre -180 e 180.")
        @DecimalMax(value = "180", message = "A longitude deve estar entre -180 e 180.")
        Double longitude,

        @NotNull(message = "Cadastre de 1 a 50 serviços.")
        @Size(min = 1, max = 50, message = "Cadastre de 1 a 50 serviços.")
        List<@NotNull(message = "Informe o serviço.") @Valid ServiceRequest> services,

        @NotNull(message = "Cadastre de 1 a 28 períodos de atendimento.")
        @Size(min = 1, max = 28, message = "Cadastre de 1 a 28 períodos de atendimento.")
        @JsonProperty("opening_hours")
        List<@NotNull(message = "Informe o período.") @Valid PeriodRequest> openingHours
) {

    /** Pelo menos um caractere visível, e nenhum dos que o PostgreSQL não grava: o nulo e surrogates soltos. */
    static final String TEXT = "[\\p{Z}\\p{Cf}]*+[^\\p{Z}\\p{Cf}\\p{Cc}\\p{Cs}][^\\p{Cc}\\p{Cs}]*+";

    public MyEstablishmentRequest {
        displayName = strip(displayName);
        category = strip(category);
        phone = phone == null || phone.isBlank() ? null : phone.replaceAll("[ ()-]", "");
        description = FreeText.clean(description);
    }

    public record AddressRequest(

            @NotNull(message = "Informe uma cidade válida.")
            @Pattern(regexp = TEXT, message = "Informe uma cidade válida.")
            @Size(max = 100, message = "A cidade deve ter no máximo 100 caracteres.")
            String city,

            @NotNull(message = "Informe um bairro válido.")
            @Pattern(regexp = TEXT, message = "Informe um bairro válido.")
            @Size(max = 100, message = "O bairro deve ter no máximo 100 caracteres.")
            String district,

            @NotNull(message = "Informe uma rua válida.")
            @Pattern(regexp = TEXT, message = "Informe uma rua válida.")
            @Size(max = 150, message = "A rua deve ter no máximo 150 caracteres.")
            String street,

            @NotNull(message = NUMBER_MESSAGE)
            @Digits(integer = 6, fraction = 0, message = NUMBER_MESSAGE)
            @Min(value = 0, message = NUMBER_MESSAGE)
            @Max(value = 999999, message = NUMBER_MESSAGE)
            BigDecimal number,

            @NotNull(message = "Informe um CEP com 8 dígitos.")
            @Pattern(regexp = "[0-9]{5}-?[0-9]{3}", message = "Informe um CEP com 8 dígitos.")
            String zipCode
    ) {

        private static final String NUMBER_MESSAGE = "Informe um número de 0 (sem número) a 999999.";

        public AddressRequest {
            city = strip(city);
            district = strip(district);
            street = strip(street);
            zipCode = strip(zipCode);
        }

        public Address toAddress() {
            return new Address(city, district, street, number.intValueExact(),
                    zipCode.substring(0, 5) + "-" + zipCode.substring(zipCode.length() - 3));
        }

    }

    public record ServiceRequest(

            /** Nulo cria o serviço. */
            UUID id,

            @NotNull(message = "Informe um nome válido.")
            @Pattern(regexp = TEXT, message = "Informe um nome válido.")
            @Size(max = 120, message = "O nome deve ter no máximo 120 caracteres.")
            String name,

            @NotNull(message = PRICE_MESSAGE)
            @Digits(integer = 8, fraction = 2, message = PRICE_MESSAGE)
            @Min(value = 0, message = PRICE_MESSAGE)
            // O @Digits deixa passar expoentes extremos, como 1e2147483647
            @DecimalMax(value = "99999999.99", message = PRICE_MESSAGE)
            BigDecimal price,

            @NotNull(message = DURATION_MESSAGE)
            @Digits(integer = 4, fraction = 0, message = DURATION_MESSAGE)
            @Min(value = 5, message = DURATION_MESSAGE)
            @Max(value = 1440, message = DURATION_MESSAGE)
            @JsonProperty("duration_minutes")
            BigDecimal durationMinutes
    ) {

        private static final String PRICE_MESSAGE = "Informe um preço de 0 a 99999999,99, com até 2 casas decimais.";
        private static final String DURATION_MESSAGE = "Informe uma duração de 5 a 1440 minutos.";

        public ServiceRequest {
            name = strip(name);
        }

    }

    public record PeriodRequest(

            @NotNull(message = DAY_MESSAGE)
            @Digits(integer = 1, fraction = 0, message = DAY_MESSAGE)
            @Min(value = 1, message = DAY_MESSAGE)
            @Max(value = 7, message = DAY_MESSAGE)
            @JsonProperty("day_of_week")
            BigDecimal dayOfWeek,

            @NotNull(message = "Informe a abertura, de 00:00 a 23:59.")
            @Pattern(regexp = HOUR, message = "Informe a abertura, de 00:00 a 23:59.")
            @JsonProperty("opens_at")
            String opensAt,

            @NotNull(message = "Informe o fechamento, de 00:01 a 24:00.")
            @Pattern(regexp = HOUR + "|24:00", message = "Informe o fechamento, de 00:01 a 24:00.")
            @JsonProperty("closes_at")
            String closesAt
    ) {

        private static final String DAY_MESSAGE = "Informe o dia de 1 (segunda) a 7 (domingo).";
        private static final String HOUR = "([01][0-9]|2[0-3]):[0-5][0-9]";

        public WeeklyPeriod toPeriod() {
            return new WeeklyPeriod(dayOfWeek.intValueExact(), opensAt, closesAt);
        }

    }

    private static String strip(String text) {
        return text == null ? null : text.strip();
    }

}
