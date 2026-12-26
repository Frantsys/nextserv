package com.unixforge.nextserv.publicservice.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.unixforge.nextserv.publicservice.model.PublicPlace;

import java.time.LocalDate;
import java.util.UUID;

public record PublicPlaceResponse(
        UUID id,
        String type,
        String name,
        String address,
        String phone,
        String whatsapp,
        String hours,
        Double latitude,
        Double longitude,
        String[] services,
        String note,
        String source,
        @JsonProperty("checked_on") LocalDate checkedOn
) {

    public static PublicPlaceResponse from(PublicPlace place) {
        return new PublicPlaceResponse(place.getId(), place.getType(), place.getName(), place.getAddress(), place.getPhone(),
                place.getWhatsapp(), place.getHours(), place.getLatitude(), place.getLongitude(), place.getServices(),
                place.getNote(), place.getSource(), place.getCheckedOn());
    }

}
