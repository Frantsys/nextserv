package com.unixforge.nextserv.establishment.controller;

import com.unixforge.nextserv.establishment.dto.MyEstablishmentRequest;
import com.unixforge.nextserv.establishment.dto.MyEstablishmentResponse;
import com.unixforge.nextserv.establishment.service.MyEstablishmentService;
import com.unixforge.nextserv.shared.security.CurrentUserId;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/v1/api/my/establishments")
@RequiredArgsConstructor
class MyEstablishmentController {

    private final MyEstablishmentService service;

    @GetMapping
    List<MyEstablishmentResponse> list(@CurrentUserId UUID accountId) {
        return service.list(accountId);
    }

    @GetMapping("/{id}")
    MyEstablishmentResponse findById(@CurrentUserId UUID accountId, @PathVariable UUID id) {
        return service.findById(accountId, id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    MyEstablishmentResponse create(@CurrentUserId UUID accountId, @RequestBody @Valid MyEstablishmentRequest request) {
        return service.create(accountId, request);
    }

    @PutMapping("/{id}")
    MyEstablishmentResponse update(@CurrentUserId UUID accountId, @PathVariable UUID id,
                                   @RequestBody @Valid MyEstablishmentRequest request) {
        return service.update(accountId, id, request);
    }

}
