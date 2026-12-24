package com.unixforge.nextserv.establishment;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Interface pública do módulo, para quem agenda serviços. */
public interface EstablishmentCatalog {

    Optional<BookableService> findService(UUID serviceId);

    /** Em uma única consulta. Ids inexistentes são ignorados e a ordem do resultado não é garantida. */
    List<EstablishmentSummary> findEstablishments(Collection<UUID> establishmentIds);

}
