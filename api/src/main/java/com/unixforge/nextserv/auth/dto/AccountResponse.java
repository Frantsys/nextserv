package com.unixforge.nextserv.auth.dto;

import com.unixforge.nextserv.auth.model.Account;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.UUID;

/** {@code hasPassword} é falso em quem só entra com o Google. */
public record AccountResponse(
        UUID id,
        String username,
        String email,
        String phone,
        String district,
        @JsonProperty("reminder_email") boolean reminderEmail,
        @JsonProperty("has_password") boolean hasPassword
) {

    public static AccountResponse from(Account account) {
        return new AccountResponse(account.getId(), account.getUsername(), account.getEmail(), account.getPhone(),
                account.getDistrict(), account.isReminderEmail(), account.getPasswordHash() != null);
    }

}
