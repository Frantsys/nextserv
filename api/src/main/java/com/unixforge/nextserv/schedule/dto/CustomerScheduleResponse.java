package com.unixforge.nextserv.schedule.dto;

import com.unixforge.nextserv.shared.account.AccountContact;
import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.unixforge.nextserv.schedule.dto.ScheduleResponse.ServiceResponse;
import com.unixforge.nextserv.schedule.model.Schedule;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.UUID;

/** Um agendamento visto pelo dono do local. Sem {@code personName}, é para a própria pessoa. */
public record CustomerScheduleResponse(
        UUID id,
        LocalDate day,
        @JsonProperty("start_time") @JsonFormat(pattern = "H:mm") LocalTime startTime,
        @JsonProperty("end_time") @JsonFormat(pattern = "H:mm") LocalTime endTime,
        ServiceResponse service,
        @JsonProperty("customer_name") String customerName,
        @JsonProperty("customer_phone") String customerPhone,
        @JsonProperty("person_name") String personName,
        String state,
        boolean cancelable
) {

    public static CustomerScheduleResponse of(Schedule schedule, AccountContact customer, LocalDateTime now) {
        return new CustomerScheduleResponse(schedule.getId(), schedule.getStartsAt().toLocalDate(),
                schedule.getStartsAt().toLocalTime(), schedule.getEndsAt().toLocalTime(), ServiceResponse.of(schedule),
                customer == null ? "Conta excluída" : customer.name(), customer == null ? null : customer.phone(),
                schedule.getPersonName(), schedule.state(now), schedule.isCancelable(now));
    }

}
