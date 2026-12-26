package com.unixforge.nextserv.schedule.controller;

import com.unixforge.nextserv.schedule.dto.AvailabilityResponse;
import com.unixforge.nextserv.schedule.dto.RatingRequest;
import com.unixforge.nextserv.schedule.dto.RescheduleRequest;
import com.unixforge.nextserv.schedule.dto.ReviewResponse;
import com.unixforge.nextserv.schedule.dto.ScheduleRequest;
import com.unixforge.nextserv.schedule.dto.ScheduleResponse;
import com.unixforge.nextserv.schedule.service.ScheduleService;
import com.unixforge.nextserv.shared.security.CurrentUserId;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/v1/api")
@RequiredArgsConstructor
class ScheduleController {

    private final ScheduleService service;

    @GetMapping("/establishments/{id}/availability")
    List<AvailabilityResponse> availability(
            @PathVariable UUID id,
            @RequestParam UUID serviceId,
            // Alguém da família da conta
            @RequestParam(required = false) UUID personId,
            @CurrentUserId UUID accountId) {

        return service.findAvailability(id, serviceId, accountId, personId);
    }

    @GetMapping("/establishments/{id}/reviews")
    ResponseEntity<List<ReviewResponse>> reviews(
            @PathVariable UUID id,
            @RequestParam(defaultValue = "0") @Min(value = 0, message = "Deve ser 0 ou mais")
            @Max(value = 10000, message = "Deve ser 10000 ou menos") int page,
            @RequestParam(defaultValue = "20") @Min(value = 1, message = "Deve ser 1 ou mais") int size) {

        Page<ReviewResponse> reviews = service.findReviews(id, page, size);

        return ResponseEntity.ok()
                .header("X-Total-Count", String.valueOf(reviews.getTotalElements()))
                .body(reviews.getContent());
    }

    @GetMapping("/schedules")
    List<ScheduleResponse> list(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            // Os cancelados também, com quem cancelou e o motivo
            @RequestParam(defaultValue = "false") boolean canceled,
            @CurrentUserId UUID accountId) {

        return service.list(accountId, from, to, canceled);
    }

    @PostMapping("/schedules")
    @ResponseStatus(HttpStatus.CREATED)
    ScheduleResponse create(@CurrentUserId UUID accountId, @RequestBody @Valid ScheduleRequest request) {
        return service.create(accountId, request);
    }

    @GetMapping("/schedules/{id}/availability")
    List<AvailabilityResponse> newTimes(@CurrentUserId UUID accountId, @PathVariable UUID id) {
        return service.findNewTimes(accountId, id);
    }

    @PutMapping("/schedules/{id}/time")
    ScheduleResponse reschedule(@CurrentUserId UUID accountId, @PathVariable UUID id,
                                @RequestBody @Valid RescheduleRequest request) {
        return service.reschedule(accountId, id, request);
    }

    @DeleteMapping("/schedules/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void cancel(@CurrentUserId UUID accountId, @PathVariable UUID id) {
        service.cancel(accountId, id);
    }

    @PutMapping("/schedules/{id}/rating")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void rate(@CurrentUserId UUID accountId, @PathVariable UUID id, @RequestBody @Valid RatingRequest request) {
        service.rate(accountId, id, request.stars().intValueExact(), request.comment());
    }

}
