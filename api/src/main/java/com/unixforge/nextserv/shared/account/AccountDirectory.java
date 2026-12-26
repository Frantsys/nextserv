package com.unixforge.nextserv.shared.account;

import java.util.Optional;
import java.util.Collection;
import java.util.List;
import java.util.UUID;

/** Nome e email das contas. Interface pelo mesmo motivo de {@code TokenVersions}: quem as conhece é o módulo {@code auth}. */
public interface AccountDirectory {

    /** Em uma única consulta. Ids inexistentes são ignorados e a ordem do resultado não é garantida. */
    List<AccountContact> findContacts(Collection<UUID> accountIds);

    /** O nome de alguém da família da conta. Vazio se não é dela. */
    Optional<String> findPersonName(UUID accountId, UUID personId);

}
