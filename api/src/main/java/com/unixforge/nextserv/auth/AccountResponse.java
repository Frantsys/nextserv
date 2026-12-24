package com.unixforge.nextserv.auth;

import java.util.UUID;

record AccountResponse(UUID id, String username, String email) {

    static AccountResponse from(Account account) {
        return new AccountResponse(account.getId(), account.getUsername(), account.getEmail());
    }

}
