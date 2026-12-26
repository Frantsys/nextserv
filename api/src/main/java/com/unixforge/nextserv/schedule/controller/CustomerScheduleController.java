package com.unixforge.nextserv.schedule.controller;

import com.unixforge.nextserv.schedule.dto.CancelRequest;
import com.unixforge.nextserv.schedule.dto.CustomerScheduleResponse;
import com.unixforge.nextserv.schedule.service.CustomerScheduleService;
import com.unixforge.nextserv.shared.security.CurrentUserId;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/v1/api/my/establishments/{establishmentId}/schedules")
@RequiredArgsConstructor
class CustomerScheduleController {

    private final CustomerScheduleService service;

    @GetMapping
    List<CustomerScheduleResponse> list(@CurrentUserId UUID accountId, @PathVariable UUID establishmentId) {
        return service.list(accountId, establishmentId);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void cancel(@CurrentUserId UUID accountId, @PathVariable UUID establishmentId, @PathVariable UUID id,
                @RequestBody @Valid CancelRequest request) {
        service.cancel(accountId, establishmentId, id, request.reason());
    }

}
