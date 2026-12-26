package com.unixforge.nextserv.shared.account;

import java.util.UUID;

/** {@code phone} pode ser nulo. {@code reminderEmail} é falso para quem desligou os lembretes. */
public record AccountContact(UUID id, String name, String email, String phone, boolean reminderEmail) {

    /** O único pedaço do nome que aparece para quem não atende a pessoa. */
    public String firstName() {
        return name.strip().split("\\s+")[0];
    }

}
