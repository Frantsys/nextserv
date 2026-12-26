package com.unixforge.nextserv.publicservice.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.unixforge.nextserv.publicservice.model.PublicGuide;

import java.time.LocalDate;

public record PublicGuideResponse(
        String id,
        String title,
        String audience,
        String[] documents,
        String cost,
        String steps,
        String source,
        @JsonProperty("checked_on") LocalDate checkedOn
) {

    public static PublicGuideResponse from(PublicGuide guide) {
        return new PublicGuideResponse(guide.getId(), guide.getTitle(), guide.getAudience(), guide.getDocuments(),
                guide.getCost(), guide.getSteps(), guide.getSource(), guide.getCheckedOn());
    }

}
