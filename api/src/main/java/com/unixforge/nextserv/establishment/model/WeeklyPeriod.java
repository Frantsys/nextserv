package com.unixforge.nextserv.establishment.model;

import com.fasterxml.jackson.annotation.JsonProperty;

/** Período de atendimento que se repete toda semana. Horas em HH:mm; {@code closesAt} pode ser 24:00, que não cabe em LocalTime. */
public record WeeklyPeriod(
        @JsonProperty("day_of_week") int dayOfWeek,
        @JsonProperty("opens_at") String opensAt,
        @JsonProperty("closes_at") String closesAt
) {}
