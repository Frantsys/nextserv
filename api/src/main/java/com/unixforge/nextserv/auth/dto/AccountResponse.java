package com.unixforge.nextserv.auth.dto;

import com.unixforge.nextserv.auth.model.Account;

import java.util.UUID;

public record AccountResponse(UUID id, String username, String email) {

    public static AccountResponse from(Account account) {
        return new AccountResponse(account.getId(), account.getUsername(), account.getEmail());
    }

}
