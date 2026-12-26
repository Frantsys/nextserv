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
        Integer stars,
        String comment,
        @JsonProperty("canceled_by") String canceledBy,
        @JsonProperty("cancel_reason") String cancelReason,
        @JsonProperty("person_name") String personName
) {

    public record ServiceResponse(
            UUID id,
            String name,
            BigDecimal price,
            @JsonProperty("duration_minutes") String durationMinutes
    ) {

        static ServiceResponse of(Schedule schedule) {
            return new ServiceResponse(schedule.getServiceId(), schedule.getServiceName(), schedule.getServicePrice(),
                    String.valueOf(schedule.getServiceDurationMinutes()));
        }

    }

    public static ScheduleResponse of(Schedule schedule, EstablishmentSummary establishment, LocalDateTime now) {
        return new ScheduleResponse(
                schedule.getId(),
                schedule.getStartsAt().toLocalDate(),
                schedule.getStartsAt().toLocalTime(),
                schedule.getEndsAt().toLocalTime(),
                ServiceResponse.of(schedule),
                establishment,
                schedule.state(now),
                schedule.isCancelable(now),
                schedule.getStars(),
                schedule.getComment(),
                schedule.getCanceledBy(),
                schedule.getCancelReason(),
                schedule.getPersonName());
    }

}
