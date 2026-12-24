package com.unixforge.nextserv.establishment;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

/** O EstablishmentSearchResultDto do app. */
record EstablishmentResponse(
        UUID id,
        String slug,
        String displayName,
        Address address,
        String category,
        BigDecimal rating,
        List<String> tags,
        @JsonProperty("proximity_meters") Integer proximityMeters,
        List<ServiceResponse> services
) {

    record ServiceResponse(
            UUID id,
            String name,
            BigDecimal price,
            @JsonProperty("duration_minutes") String durationMinutes
    ) {}

    static EstablishmentResponse of(Establishment establishment, List<String> tags, Integer proximityMeters) {
        return new EstablishmentResponse(
                establishment.getId(),
                establishment.getSlug(),
                establishment.getDisplayName(),
                establishment.getAddress(),
                establishment.getCategory(),
                establishment.getRating(),
                tags,
                proximityMeters,
                establishment.getServices().stream()
                        .map(service -> new ServiceResponse(service.getId(), service.getName(), service.getPrice(),
                                String.valueOf(service.getDurationMinutes())))
                        .toList());
    }

}
