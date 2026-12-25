package com.unixforge.nextserv.auth.dto;

import com.unixforge.nextserv.auth.validation.Email;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record ForgotPasswordRequest(

        @NotNull(message = Email.MESSAGE)
        @Pattern(regexp = Email.REGEX, message = Email.MESSAGE)
        String email
) {

    public ForgotPasswordRequest {
        email = Email.normalize(email);
    }

}
