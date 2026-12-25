package com.unixforge.nextserv.schedule.controller;

import com.unixforge.nextserv.schedule.dto.ScheduleRequest;
import com.unixforge.nextserv.schedule.dto.ScheduleResponse;
import com.unixforge.nextserv.schedule.service.ScheduleService;
import com.unixforge.nextserv.shared.security.CurrentUserId;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/v1/api")
@RequiredArgsConstructor
class ScheduleController {

    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("H:mm");

    private final ScheduleService service;

    @GetMapping("/establishments/{id}/availability")
    List<String> availability(
            @PathVariable UUID id,
            @RequestParam UUID serviceId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate day,
            @CurrentUserId UUID accountId) {

        return service.findAvailable(id, serviceId, day, accountId).stream().map(TIME::format).toList();
    }

    @GetMapping("/schedules")
    List<ScheduleResponse> list(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @CurrentUserId UUID accountId) {

        return service.list(accountId, from, to);
    }

    @PostMapping("/schedules")
    @ResponseStatus(HttpStatus.CREATED)
    ScheduleResponse create(@CurrentUserId UUID accountId, @RequestBody @Valid ScheduleRequest request) {
        return service.create(accountId, request);
    }

    @DeleteMapping("/schedules/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void cancel(@CurrentUserId UUID accountId, @PathVariable UUID id) {
        service.cancel(accountId, id);
    }

}
