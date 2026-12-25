package com.unixforge.nextserv.favorite.controller;

import com.unixforge.nextserv.favorite.service.FavoriteService;
import com.unixforge.nextserv.shared.security.CurrentUserId;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/v1/api/favorites")
@RequiredArgsConstructor
class FavoriteController {

    private final FavoriteService service;

    @GetMapping
    List<UUID> list(@CurrentUserId UUID accountId) {
        return service.findEstablishmentIds(accountId);
    }

    @PutMapping("/{establishmentId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void add(@CurrentUserId UUID accountId, @PathVariable UUID establishmentId) {
        service.add(accountId, establishmentId);
    }

    @DeleteMapping("/{establishmentId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void remove(@CurrentUserId UUID accountId, @PathVariable UUID establishmentId) {
        service.remove(accountId, establishmentId);
    }

}
