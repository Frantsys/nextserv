package com.unixforge.nextserv.establishment.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.unixforge.nextserv.establishment.model.Address;
import com.unixforge.nextserv.establishment.model.Establishment;
import com.unixforge.nextserv.establishment.model.WeeklyPeriod;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

/** O local como o dono o edita: o corpo de {@link MyEstablishmentRequest} mais {@code id} e {@code slug}. */
public record MyEstablishmentResponse(
        UUID id,
        String slug,
        String displayName,
        String category,
        String phone,
        String description,
        Address address,
        double latitude,
        double longitude,
        List<ServiceResponse> services,
        @JsonProperty("opening_hours") List<WeeklyPeriod> openingHours
) {

    public record ServiceResponse(
            UUID id,
            String name,
            BigDecimal price,
            @JsonProperty("duration_minutes") int durationMinutes
    ) {}

    public static MyEstablishmentResponse of(Establishment establishment, List<WeeklyPeriod> openingHours) {
        return new MyEstablishmentResponse(
                establishment.getId(),
                establishment.getSlug(),
                establishment.getDisplayName(),
                establishment.getCategory(),
                establishment.getPhone(),
                establishment.getDescription(),
                establishment.getAddress(),
                establishment.getLatitude(),
                establishment.getLongitude(),
                establishment.getServices().stream()
                        .map(service -> new ServiceResponse(service.getId(), service.getName(), service.getPrice(),
                                service.getDurationMinutes()))
                        .toList(),
                openingHours);
    }

}
