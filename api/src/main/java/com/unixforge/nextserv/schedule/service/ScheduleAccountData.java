package com.unixforge.nextserv.schedule.service;

import com.unixforge.nextserv.establishment.EstablishmentCatalog;
import com.unixforge.nextserv.schedule.repository.ScheduleRepository;
import com.unixforge.nextserv.shared.account.AccountData;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/** Os agendamentos da conta e os dos locais dela. */
@Component
@RequiredArgsConstructor
class ScheduleAccountData implements AccountData {

    private static final String REASON = "O local saiu do NextServ.";

    private final ScheduleRepository repository;
    private final ScheduleService schedules;
    private final EstablishmentCatalog catalog;
    private final ScheduleMailer mailer;
    private final Clock clock;

    @Override
    public Map<String, Object> export(UUID accountId) {
        return Map.of("schedules", schedules.list(accountId, null, null, true));
    }

    @Override
    public void erase(UUID accountId) {
        Instant now = clock.instant();
        LocalDateTime localNow = LocalDateTime.now(clock);

        // Os próprios primeiro: assim, os que a pessoa marcou nos locais dela não geram aviso
        repository.cancelAllOfAccount(accountId, now, localNow);
        repository.anonymize(accountId);

        List<UUID> places = catalog.removeAllOf(accountId);
        List<UUID> canceled = repository.findIdsToCancel(places, localNow);
        repository.cancelAllOfEstablishments(places, REASON, now, localNow);

        // Só depois da transação: antes, quem envia ainda não veria o motivo, e ela pode ser desfeita
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                mailer.sendCanceledByOwner(canceled);
            }
        });
    }

}
