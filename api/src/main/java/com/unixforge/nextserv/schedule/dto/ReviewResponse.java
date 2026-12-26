package com.unixforge.nextserv.schedule.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.LocalDate;
import java.util.UUID;

/** Avaliação com comentário. {@code author} é só o primeiro nome, e {@code day}, o do atendimento. */
public record ReviewResponse(
        UUID id,
        String author,
        int stars,
        String comment,
        LocalDate day,
        @JsonProperty("service_name") String serviceName
) {}
