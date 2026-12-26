package com.unixforge.nextserv.establishment;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Interface pública do módulo, para quem agenda serviços. */
public interface EstablishmentCatalog {

    Optional<BookableService> findService(UUID serviceId);

    /** Na transação de quem chama: até ela terminar, o serviço e o horário do local não mudam. */
    Optional<BookableService> findServiceForBooking(UUID serviceId);

    /** Na transação de quem chama: até ela terminar, o horário do local não muda. */
    void lockForBooking(UUID establishmentId);

    /** Na transação de quem chama. Tira do ar os locais da conta, que fica sem nenhum, e devolve os ids deles. */
    List<UUID> removeAllOf(UUID ownerId);

    boolean isOwner(UUID accountId, UUID establishmentId);

    /** Em uma única consulta, com os que saíram do ar. Ids inexistentes são ignorados e a ordem do resultado não é garantida. */
    List<EstablishmentSummary> findEstablishments(Collection<UUID> establishmentIds);

    /** Em ordem e com {@code from} e {@code to} incluídos. Dia fechado não tem período. */
    List<OpeningPeriod> findOpeningPeriods(UUID establishmentId, LocalDate from, LocalDate to);

    /** Na transação de quem chama. {@code previousStars} é a nota que está sendo trocada, ou nulo na primeira avaliação. */
    void rate(UUID establishmentId, Integer previousStars, int stars);

}
