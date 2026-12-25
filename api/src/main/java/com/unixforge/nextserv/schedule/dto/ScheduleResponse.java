package com.unixforge.nextserv.schedule.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.unixforge.nextserv.establishment.EstablishmentSummary;
import com.unixforge.nextserv.schedule.model.Schedule;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.UUID;

/** O Schedule do app. */
public record ScheduleResponse(
        UUID id,
        LocalDate day,
        @JsonProperty("start_time") @JsonFormat(pattern = "H:mm") LocalTime startTime,
        @JsonProperty("end_time") @JsonFormat(pattern = "H:mm") LocalTime endTime,
        ServiceResponse service,
        EstablishmentSummary establishment,
        String state,
        boolean cancelable,
        Integer stars
) {

    public record ServiceResponse(
            UUID id,
            String name,
            BigDecimal price,
            @JsonProperty("duration_minutes") String durationMinutes
    ) {}

    public static ScheduleResponse of(Schedule schedule, EstablishmentSummary establishment, LocalDateTime now) {
        return new ScheduleResponse(
                schedule.getId(),
                schedule.getStartsAt().toLocalDate(),
                schedule.getStartsAt().toLocalTime(),
                schedule.getEndsAt().toLocalTime(),
                new ServiceResponse(schedule.getServiceId(), schedule.getServiceName(), schedule.getServicePrice(),
                        String.valueOf(schedule.getServiceDurationMinutes())),
                establishment,
                schedule.isDone(now) ? "done" : "pending",
                schedule.getStartsAt().isAfter(now),
                schedule.getStars());
    }

}
