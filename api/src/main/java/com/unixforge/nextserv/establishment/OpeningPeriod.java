package com.unixforge.nextserv.establishment;

import java.time.LocalDateTime;

/** Período de atendimento em uma data. O que vai até a meia-noite fecha às 0:00 do dia seguinte. */
public record OpeningPeriod(LocalDateTime opensAt, LocalDateTime closesAt) {}
