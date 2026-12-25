package com.unixforge.nextserv.auth.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

public record AuthOptionsResponse(boolean google, @JsonProperty("password_recovery") boolean passwordRecovery) {}
