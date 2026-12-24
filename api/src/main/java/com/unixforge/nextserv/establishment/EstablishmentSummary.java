package com.unixforge.nextserv.establishment;

import java.util.UUID;

public record EstablishmentSummary(UUID id, String slug, String displayName, String category) {}
