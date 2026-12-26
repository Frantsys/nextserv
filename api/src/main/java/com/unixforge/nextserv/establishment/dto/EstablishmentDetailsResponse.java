package com.unixforge.nextserv.establishment.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.JsonUnwrapped;
import com.unixforge.nextserv.establishment.model.WeeklyPeriod;

import java.util.List;

/** O mesmo local da busca, com o que só aparece na página dele. */
public record EstablishmentDetailsResponse(
        @JsonUnwrapped EstablishmentResponse establishment,
        String phone,
        String description,
        @JsonProperty("opening_hours") List<WeeklyPeriod> openingHours,
        @JsonProperty("open_now") boolean openNow
) {}
