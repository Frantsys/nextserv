package com.unixforge.nextserv.schedule.service;

import com.unixforge.nextserv.establishment.BookableService;
import com.unixforge.nextserv.establishment.EstablishmentCatalog;
import com.unixforge.nextserv.establishment.EstablishmentSummary;
import com.unixforge.nextserv.schedule.dto.AvailabilityResponse;
import com.unixforge.nextserv.schedule.dto.AvailabilityResponse.TimeResponse;
import com.unixforge.nextserv.schedule.dto.RescheduleRequest;
import com.unixforge.nextserv.schedule.dto.ReviewResponse;
import com.unixforge.nextserv.schedule.dto.ScheduleRequest;
import com.unixforge.nextserv.schedule.dto.ScheduleResponse;
import com.unixforge.nextserv.schedule.model.Schedule;
import com.unixforge.nextserv.schedule.repository.ScheduleRepository;
import com.unixforge.nextserv.shared.account.AccountContact;
import com.unixforge.nextserv.shared.account.AccountDirectory;
import com.unixforge.nextserv.shared.exception.BusinessException;
import com.unixforge.nextserv.shared.exception.ConflictException;
import com.unixforge.nextserv.shared.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.SortedMap;
import java.util.TreeMap;
import java.util.UUID;
import java.util.function.Function;
import java.util.function.Predicate;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Service
@RequiredArgsConstructor
public class ScheduleService {

    private static final int BOOKING_DAYS = 7;
    private static final int MAX_REVIEWS = 50;

    // Fora disso o PostgreSQL recusaria a data
    private static final LocalDate MIN_DAY = LocalDate.of(1, 1, 1);
    private static final LocalDate MAX_DAY = LocalDate.of(9999, 12, 31);

    private static final int ESTABLISHMENT_LOCK = 1;
    private static final int ACCOUNT_LOCK = 2;

    private final ScheduleRepository repository;
    private final EstablishmentCatalog catalog;
    private final AccountDirectory accounts;
    private final Clock clock;

    /** Os horários ocupados, no local ou na agenda da pessoa, também vêm, marcados. {@code accountId} e {@code personId} podem ser nulos. */
    public List<AvailabilityResponse> findAvailability(UUID establishmentId, UUID serviceId, UUID accountId, UUID personId) {
        BookableService service = catalog.findService(serviceId)
                .filter(found -> found.establishment().id().equals(establishmentId))
                .orElseThrow(ScheduleService::serviceNotFound);

        return availability(establishmentId, accountId, personId, service.durationMinutes(), null);
    }

    /** Para remarcar: vale a duração combinada, e o próprio agendamento não ocupa o horário dele. */
    public List<AvailabilityResponse> findNewTimes(UUID accountId, UUID id) {
        Schedule schedule = repository.findByIdAndAccountIdAndCanceledAtIsNull(id, accountId)
                .orElseThrow(ScheduleService::scheduleNotFound);

        return availability(schedule.getEstablishmentId(), accountId, schedule.getPersonId(), schedule.getServiceDurationMinutes(), id);
    }

    private List<AvailabilityResponse> availability(UUID establishmentId, UUID accountId, UUID personId, int minutes,
                                                    UUID ignoredId) {
        SortedMap<LocalDate, List<LocalDateTime>> slots = slots(establishmentId, minutes);
        List<Schedule> busy = repository.findBusy(establishmentId, accountId, personId,
                        slots.firstKey().atStartOfDay(), slots.lastKey().plusDays(1).atStartOfDay()).stream()
                .filter(other -> !other.getId().equals(ignoredId))
                .toList();
        Predicate<LocalDateTime> free = start -> busy.stream().noneMatch(other -> start.isBefore(other.getEndsAt())
                && other.getStartsAt().isBefore(start.plusMinutes(minutes)));

        return slots.entrySet().stream()
                .map(day -> new AvailabilityResponse(day.getKey(), day.getValue().stream()
                        .map(start -> new TimeResponse(start.toLocalTime(), free.test(start)))
                        .toList()))
                .toList();
    }

    public List<ScheduleResponse> list(UUID accountId, LocalDate from, LocalDate to, boolean canceled) {
        LocalDate first = from == null ? MIN_DAY : from;
        LocalDate last = to == null ? MAX_DAY : to;

        if (first.isBefore(MIN_DAY) || last.isAfter(MAX_DAY)) {
            throw new BusinessException("Data fora do intervalo aceito");
        }
        if (first.isAfter(last)) {
            throw new BusinessException("A data inicial deve ser anterior ou igual à final");
        }

        List<Schedule> schedules = repository.find(accountId, canceled, first.atStartOfDay(), last.plusDays(1).atStartOfDay());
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
        String personName = request.personId() == null ? null
                : accounts.findPersonName(accountId, request.personId())
                        .orElseThrow(() -> new ResourceNotFoundException("Pessoa não encontrada"));
        BookableService service = catalog.findServiceForBooking(request.serviceId())
                .orElseThrow(ScheduleService::serviceNotFound);

        LocalDateTime start = request.day().atTime(request.startTime());
        requireListed(start, service.establishment().id(), service.durationMinutes());
        lock(service.establishment().id(), accountId);

        return save(new Schedule(accountId, request.personId(), personName, service, start, clock), service.establishment());
    }

    /** O horário antigo só fica livre se o novo for aceito: é a mesma linha que muda. */
    @Transactional
    public ScheduleResponse reschedule(UUID accountId, UUID id, RescheduleRequest request) {
        UUID establishmentId = repository.findEstablishmentIdOfActive(id, accountId)
                .orElseThrow(ScheduleService::scheduleNotFound);
        catalog.lockForBooking(establishmentId);
        lock(establishmentId, accountId);

        // Só agora a linha é lida: antes das travas, outra mudança poderia estar em andamento
        Schedule schedule = repository.findActiveForUpdate(id, accountId).orElseThrow(ScheduleService::scheduleNotFound);
        if (!schedule.isCancelable(LocalDateTime.now(clock))) {
            throw new ConflictException("Este agendamento já começou e não pode ser remarcado");
        }

        LocalDateTime start = request.day().atTime(request.startTime());
        requireListed(start, establishmentId, schedule.getServiceDurationMinutes());
        schedule.moveTo(start, clock);

        return save(schedule, catalog.findEstablishments(List.of(establishmentId)).getFirst());
    }

    private void requireListed(LocalDateTime start, UUID establishmentId, int minutes) {
        if (!slots(establishmentId, minutes).getOrDefault(start.toLocalDate(), List.of()).contains(start)) {
            throw new BusinessException("Horário fora da grade de atendimento");
        }
    }

    private void lock(UUID establishmentId, UUID accountId) {
        // Quem decide o conflito são as constraints. As travas, sempre nesta ordem, só põem os concorrentes em fila:
        // sem elas, duas inserções simultâneas esperam uma pela outra e o PostgreSQL aborta uma por deadlock
        repository.lock(ESTABLISHMENT_LOCK, establishmentId);
        repository.lock(ACCOUNT_LOCK, accountId);
    }

    private ScheduleResponse save(Schedule schedule, EstablishmentSummary establishment) {
        try {
            return ScheduleResponse.of(repository.saveAndFlush(schedule), establishment, LocalDateTime.now(clock));
        } catch (DataIntegrityViolationException ex) {
            String message = String.valueOf(ex.getMessage());
            if (message.contains("ex_schedules_establishment_overlap")) {
                throw new ConflictException("Este horário já está ocupado no estabelecimento");
            }
            if (message.contains("ex_schedules_account_overlap")) {
                throw new ConflictException((schedule.getPersonName() == null ? "Você" : schedule.getPersonName())
                        + " já tem um agendamento nesse horário");
            }
            if (message.contains("fk_schedules_account")) {
                throw new InvalidBearerTokenException("Conta inexistente", ex);
            }
            throw ex;
        }
    }

    public void cancel(UUID accountId, UUID id) {
        if (repository.cancel(id, accountId, clock.instant(), LocalDateTime.now(clock)) == 0) {
            if (repository.existsByIdAndAccountId(id, accountId)) {
                throw new ConflictException("Este agendamento já começou e não pode ser cancelado");
            }
            throw scheduleNotFound();
        }
    }

    @Transactional
    public void rate(UUID accountId, UUID id, int stars, String comment) {
        // Sem a trava, duas avaliações simultâneas deste agendamento contariam como duas no local
        Schedule schedule = repository.findActiveForUpdate(id, accountId).orElseThrow(ScheduleService::scheduleNotFound);
        if (!schedule.isDone(LocalDateTime.now(clock))) {
            throw new ConflictException("Só é possível avaliar depois do atendimento");
        }

        catalog.rate(schedule.getEstablishmentId(), schedule.getStars(), stars);
        schedule.rate(stars, comment);
    }

    /** Só as que têm comentário, da mais recente à mais antiga. */
    public Page<ReviewResponse> findReviews(UUID establishmentId, int page, int size) {
        Page<Schedule> schedules = repository.findByEstablishmentIdAndCommentIsNotNullOrderByStartsAtDescIdAsc(
                establishmentId, PageRequest.of(page, Math.min(size, MAX_REVIEWS)));
        Map<UUID, String> names = accounts
                .findContacts(schedules.stream().map(Schedule::getAccountId).collect(Collectors.toSet())).stream()
                .collect(Collectors.toMap(AccountContact::id, AccountContact::firstName));

        return schedules.map(schedule -> new ReviewResponse(schedule.getId(), names.get(schedule.getAccountId()),
                schedule.getStars(), schedule.getComment(), schedule.getStartsAt().toLocalDate(), schedule.getServiceName()));
    }

    /**
     * Única definição da janela e da grade: em cada período de atendimento, inícios futuros de hora em hora em que o
     * serviço termina até o fechamento. São sempre 7 dias, a partir de hoje se ainda houver início, senão de amanhã.
     */
    private SortedMap<LocalDate, List<LocalDateTime>> slots(UUID establishmentId, int minutes) {
        LocalDateTime now = LocalDateTime.now(clock);
        LocalDate today = now.toLocalDate();

        Map<LocalDate, List<LocalDateTime>> starts = catalog
                .findOpeningPeriods(establishmentId, today, today.plusDays(BOOKING_DAYS)).stream()
                .flatMap(period -> Stream.iterate(period.opensAt(),
                        start -> !start.plusMinutes(minutes).isAfter(period.closesAt()),
                        start -> start.plusHours(1)))
                .filter(start -> start.isAfter(now))
                .collect(Collectors.groupingBy(LocalDateTime::toLocalDate));

        LocalDate first = starts.containsKey(today) ? today : today.plusDays(1);
        return first.datesUntil(first.plusDays(BOOKING_DAYS)).collect(Collectors.toMap(
                Function.identity(), day -> starts.getOrDefault(day, List.of()), (a, b) -> a, TreeMap::new));
    }

    private static ResourceNotFoundException serviceNotFound() {
        return new ResourceNotFoundException("Serviço não encontrado");
    }

    private static ResourceNotFoundException scheduleNotFound() {
        return new ResourceNotFoundException("Agendamento não encontrado");
    }

}
