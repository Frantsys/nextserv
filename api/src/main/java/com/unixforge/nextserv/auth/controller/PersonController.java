package com.unixforge.nextserv.auth.controller;

import com.unixforge.nextserv.auth.dto.PersonRequest;
import com.unixforge.nextserv.auth.dto.PersonResponse;
import com.unixforge.nextserv.auth.service.PersonService;
import com.unixforge.nextserv.shared.security.CurrentUserId;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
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
@RequestMapping("/v1/api/people")
@RequiredArgsConstructor
class PersonController {

    private final PersonService service;

    @GetMapping
    List<PersonResponse> list(@CurrentUserId UUID accountId) {
        return service.list(accountId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    PersonResponse create(@CurrentUserId UUID accountId, @RequestBody @Valid PersonRequest request) {
        return service.create(accountId, request);
    }

    @PutMapping("/{id}")
    PersonResponse update(@CurrentUserId UUID accountId, @PathVariable UUID id, @RequestBody @Valid PersonRequest request) {
        return service.update(accountId, id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@CurrentUserId UUID accountId, @PathVariable UUID id) {
        service.delete(accountId, id);
    }

}
