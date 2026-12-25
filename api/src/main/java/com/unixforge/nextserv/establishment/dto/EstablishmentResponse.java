package com.unixforge.nextserv.establishment.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.unixforge.nextserv.establishment.model.Address;
import com.unixforge.nextserv.establishment.model.Establishment;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

/** O EstablishmentSearchResultDto do app. */
public record EstablishmentResponse(
        UUID id,
        String slug,
        String displayName,
        Address address,
        String category,
        double latitude,
        double longitude,
        BigDecimal rating,
        @JsonProperty("rating_count") int ratingCount,
        List<String> tags,
        @JsonProperty("proximity_meters") Integer proximityMeters,
        List<ServiceResponse> services
) {

    public record ServiceResponse(
            UUID id,
            String name,
            BigDecimal price,
            @JsonProperty("duration_minutes") String durationMinutes
    ) {}

    public static EstablishmentResponse of(Establishment establishment, List<String> tags, Integer proximityMeters) {
        return new EstablishmentResponse(
                establishment.getId(),
                establishment.getSlug(),
                establishment.getDisplayName(),
                establishment.getAddress(),
                establishment.getCategory(),
                establishment.getLatitude(),
                establishment.getLongitude(),
                establishment.getRatingCount() == 0 ? null : establishment.getRating(),
                establishment.getRatingCount(),
                tags,
                proximityMeters,
                establishment.getServices().stream()
                        .map(service -> new ServiceResponse(service.getId(), service.getName(), service.getPrice(),
                                String.valueOf(service.getDurationMinutes())))
                        .toList());
    }

}
