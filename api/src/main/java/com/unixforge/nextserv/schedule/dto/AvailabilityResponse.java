package com.unixforge.nextserv.schedule.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

/** Um dia da agenda. Sem horários quando o local está fechado ou o serviço não cabe. */
public record AvailabilityResponse(LocalDate day, List<TimeResponse> times) {

    public record TimeResponse(
            @JsonProperty("start_time") @JsonFormat(pattern = "H:mm") LocalTime startTime,
            boolean available
    ) {}

}
