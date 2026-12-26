package com.unixforge.nextserv.schedule.service;

import java.util.function.Function;
import com.unixforge.nextserv.establishment.EstablishmentCatalog;
import com.unixforge.nextserv.schedule.dto.CustomerScheduleResponse;
import com.unixforge.nextserv.schedule.model.Schedule;
import com.unixforge.nextserv.schedule.repository.ScheduleRepository;
import com.unixforge.nextserv.shared.account.AccountContact;
import com.unixforge.nextserv.shared.account.AccountDirectory;
import com.unixforge.nextserv.shared.exception.ConflictException;
import com.unixforge.nextserv.shared.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

/** Os agendamentos de um local, para o dono dele. */
@Service
@RequiredArgsConstructor
public class CustomerScheduleService {

    private final ScheduleRepository repository;
    private final EstablishmentCatalog catalog;
    private final AccountDirectory accounts;
    private final ScheduleMailer mailer;
    private final Clock clock;

    /** Os de hoje em diante, sem os cancelados. */
    public List<CustomerScheduleResponse> list(UUID ownerId, UUID establishmentId) {
        requireOwner(ownerId, establishmentId);

        List<Schedule> schedules =
                repository.findActiveOfEstablishment(establishmentId, LocalDate.now(clock).atStartOfDay());
        Map<UUID, AccountContact> customers = accounts
                .findContacts(schedules.stream().map(Schedule::getAccountId).collect(Collectors.toSet())).stream()
                .collect(Collectors.toMap(AccountContact::id, Function.identity()));
        LocalDateTime now = LocalDateTime.now(clock);

        return schedules.stream()
                .map(schedule -> CustomerScheduleResponse.of(schedule, customers.get(schedule.getAccountId()), now))
                .toList();
    }

    /** Repetir não troca o motivo nem manda outro email. */
    public void cancel(UUID ownerId, UUID establishmentId, UUID id, String reason) {
        requireOwner(ownerId, establishmentId);

        if (repository.cancelByOwner(id, establishmentId, reason, clock.instant(), LocalDateTime.now(clock)) == 1) {
            mailer.sendCanceledByOwner(List.of(id));
            return;
        }

        Schedule schedule = repository.findByIdAndEstablishmentId(id, establishmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Agendamento não encontrado"));
        if (schedule.getCanceledAt() == null) {
            throw new ConflictException("Este agendamento já começou e não pode ser cancelado");
        }
    }

    private void requireOwner(UUID ownerId, UUID establishmentId) {
        if (!catalog.isOwner(ownerId, establishmentId)) {
            throw new ResourceNotFoundException("Estabelecimento não encontrado");
        }
    }

}
