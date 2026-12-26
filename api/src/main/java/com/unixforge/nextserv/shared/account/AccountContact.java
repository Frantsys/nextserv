package com.unixforge.nextserv.shared.account;

import java.util.UUID;

public record AccountContact(UUID id, String name, String email) {

    /** O único pedaço do nome que aparece para quem não atende a pessoa. */
    public String firstName() {
        return name.strip().split("\\s+")[0];
    }

}
