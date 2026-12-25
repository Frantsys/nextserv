package com.unixforge.nextserv.favorite.model;

import jakarta.persistence.Embeddable;

import java.util.UUID;

@Embeddable
public record FavoriteId(UUID accountId, UUID establishmentId) {}
