package com.unixforge.nextserv.schedule.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.OptBoolean;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.time.LocalTime;

// lenient = FALSE pelo mesmo motivo de ScheduleRequest
public record RescheduleRequest(

        @NotNull(message = "Informe o dia")
        @JsonFormat(pattern = "uuuu-MM-dd", lenient = OptBoolean.FALSE)
        LocalDate day,

        @NotNull(message = "Informe o horário")
        @JsonProperty("start_time")
        @JsonFormat(pattern = "H:mm", lenient = OptBoolean.FALSE)
        LocalTime startTime
) {}
