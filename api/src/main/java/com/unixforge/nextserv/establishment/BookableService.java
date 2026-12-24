package com.unixforge.nextserv.establishment;

import java.math.BigDecimal;
import java.util.UUID;

/** Serviço com o estabelecimento que o oferece. */
public record BookableService(UUID id, String name, BigDecimal price, int durationMinutes, EstablishmentSummary establishment) {}
