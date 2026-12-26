package com.unixforge.nextserv.publicservice.controller;

import com.unixforge.nextserv.publicservice.dto.PublicGuideResponse;
import com.unixforge.nextserv.publicservice.dto.PublicPlaceResponse;
import com.unixforge.nextserv.publicservice.service.PublicServiceService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/v1/api")
@RequiredArgsConstructor
class PublicServiceController {

    private final PublicServiceService service;

    @GetMapping("/public-places")
    List<PublicPlaceResponse> places() {
        return service.places();
    }

    @GetMapping("/public-places/{id}")
    PublicPlaceResponse place(@PathVariable UUID id) {
        return service.place(id);
    }

    @GetMapping("/public-guides")
    List<PublicGuideResponse> guides() {
        return service.guides();
    }

}
