package com.unixforge.nextserv.schedule.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.OptBoolean;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

// lenient = FALSE: sem isso 2026-02-30 viraria 28/02 e um instante em UTC seria aceito como dia
public record ScheduleRequest(

        @NotNull(message = "Informe o serviço")
        UUID serviceId,

        @NotNull(message = "Informe o dia")
        @JsonFormat(pattern = "uuuu-MM-dd", lenient = OptBoolean.FALSE)
        LocalDate day,

        @NotNull(message = "Informe o horário")
        @JsonProperty("start_time")
        @JsonFormat(pattern = "H:mm", lenient = OptBoolean.FALSE)
        LocalTime startTime,

        /** Alguém da família; nulo é a própria pessoa. */
        UUID personId
) {}
