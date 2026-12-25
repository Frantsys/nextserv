package com.unixforge.nextserv.schedule.service;

import com.unixforge.nextserv.establishment.BookableService;
import com.unixforge.nextserv.establishment.EstablishmentCatalog;
import com.unixforge.nextserv.establishment.EstablishmentSummary;
import com.unixforge.nextserv.schedule.dto.ScheduleRequest;
import com.unixforge.nextserv.schedule.dto.ScheduleResponse;
import com.unixforge.nextserv.schedule.model.Schedule;
import com.unixforge.nextserv.schedule.repository.ScheduleRepository;
import com.unixforge.nextserv.shared.exception.BusinessException;
import com.unixforge.nextserv.shared.exception.ConflictException;
import com.unixforge.nextserv.shared.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Service
@RequiredArgsConstructor
public class ScheduleService {

    private static final int BOOKING_DAYS = 7;
    private static final LocalTime OPENING = LocalTime.of(8, 0);
    private static final LocalTime CLOSING = LocalTime.of(18, 0);

    // Fora disso o PostgreSQL recusaria a data
    private static final LocalDate MIN_DAY = LocalDate.of(1, 1, 1);
    private static final LocalDate MAX_DAY = LocalDate.of(9999, 12, 31);

    private static final int ESTABLISHMENT_LOCK = 1;
    private static final int ACCOUNT_LOCK = 2;

    private final ScheduleRepository repository;
    private final EstablishmentCatalog catalog;
    private final Clock clock;

    public List<LocalTime> findAvailable(UUID establishmentId, UUID serviceId, LocalDate day, UUID accountId) {
        BookableService service = catalog.findService(serviceId)
                .filter(found -> found.establishment().id().equals(establishmentId))
                .orElseThrow(ScheduleService::serviceNotFound);

        List<LocalDateTime> slots = slots(day, service.durationMinutes());
        List<Schedule> busy = repository.findBusy(establishmentId, accountId, day.atTime(OPENING), day.atTime(CLOSING));

        return slots.stream()
                .filter(start -> busy.stream().noneMatch(other -> start.isBefore(other.getEndsAt())
                        && other.getStartsAt().isBefore(start.plusMinutes(service.durationMinutes()))))
                .map(LocalDateTime::toLocalTime)
                .toList();
    }

    public List<ScheduleResponse> list(UUID accountId, LocalDate from, LocalDate to) {
        LocalDate first = from == null ? MIN_DAY : from;
        LocalDate last = to == null ? MAX_DAY : to;

        if (first.isBefore(MIN_DAY) || last.isAfter(MAX_DAY)) {
            throw new BusinessException("Data fora do intervalo aceito");
        }
        if (first.isAfter(last)) {
            throw new BusinessException("A data inicial deve ser anterior ou igual à final");
        }

        List<Schedule> schedules = repository.findActive(accountId, first.atStartOfDay(), last.plusDays(1).atStartOfDay());
        Map<UUID, EstablishmentSummary> establishments = catalog
                .findEstablishments(schedules.stream().map(Schedule::getEstablishmentId).collect(Collectors.toSet())).stream()
                .collect(Collectors.toMap(EstablishmentSummary::id, Function.identity()));
        LocalDateTime now = LocalDateTime.now(clock);

        return schedules.stream()
                .map(schedule -> ScheduleResponse.of(schedule, establishments.get(schedule.getEstablishmentId()), now))
                .toList();
    }

    @Transactional
    public ScheduleResponse create(UUID accountId, ScheduleRequest request) {
        BookableService service = catalog.findService(request.serviceId()).orElseThrow(ScheduleService::serviceNotFound);

        LocalDateTime start = request.day().atTime(request.startTime());
        if (!slots(request.day(), service.durationMinutes()).contains(start)) {
            throw new BusinessException("Horário fora da grade de atendimento");
        }

        // Quem decide o conflito são as constraints. As travas, sempre nesta ordem, só põem os concorrentes em fila:
        // sem elas, duas inserções simultâneas esperam uma pela outra e o PostgreSQL aborta uma por deadlock
        repository.lock(ESTABLISHMENT_LOCK, service.establishment().id());
        repository.lock(ACCOUNT_LOCK, accountId);

        try {
            Schedule schedule = repository.saveAndFlush(new Schedule(accountId, service, start));
            return ScheduleResponse.of(schedule, service.establishment(), LocalDateTime.now(clock));
        } catch (DataIntegrityViolationException ex) {
            String message = String.valueOf(ex.getMessage());
            if (message.contains("ex_schedules_establishment_overlap")) {
                throw new ConflictException("Este horário já está ocupado no estabelecimento");
            }
            if (message.contains("ex_schedules_account_overlap")) {
                throw new ConflictException("Você já tem um agendamento nesse horário");
            }
            if (message.contains("fk_schedules_account")) {
                throw new InvalidBearerTokenException("Conta inexistente", ex);
            }
            throw ex;
        }
    }

    public void cancel(UUID accountId, UUID id) {
        if (repository.cancel(id, accountId, clock.instant()) == 0) {
            throw new ResourceNotFoundException("Agendamento não encontrado");
        }
    }

    /** Única definição da janela e da grade: inícios de hora em hora em que o serviço termina até o fechamento. */
    private List<LocalDateTime> slots(LocalDate day, int durationMinutes) {
        LocalDate today = LocalDate.now(clock);
        if (!day.isAfter(today) || day.isAfter(today.plusDays(BOOKING_DAYS))) {
            throw new BusinessException("Escolha um dia entre amanhã e os próximos " + BOOKING_DAYS + " dias");
        }

        LocalDateTime closing = day.atTime(CLOSING);
        return Stream.iterate(day.atTime(OPENING), start -> !start.plusMinutes(durationMinutes).isAfter(closing),
                start -> start.plusHours(1)).toList();
    }

    private static ResourceNotFoundException serviceNotFound() {
        return new ResourceNotFoundException("Serviço não encontrado");
    }

}
