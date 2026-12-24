package com.unixforge.nextserv.favorite;

import jakarta.persistence.Embeddable;

import java.util.UUID;

@Embeddable
record FavoriteId(UUID accountId, UUID establishmentId) {}
