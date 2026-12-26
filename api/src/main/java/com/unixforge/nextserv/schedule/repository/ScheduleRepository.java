package com.unixforge.nextserv.schedule.repository;

import java.util.Collection;
import com.unixforge.nextserv.schedule.model.Schedule;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ScheduleRepository extends JpaRepository<Schedule, UUID> {

    @Query("""
            SELECT s FROM Schedule s
            WHERE s.accountId = :accountId AND (:canceled = true OR s.canceledAt IS NULL) AND s.startsAt >= :from AND s.startsAt < :until
            ORDER BY s.startsAt, s.id
            """)
    List<Schedule> find(UUID accountId, boolean canceled, LocalDateTime from, LocalDateTime until);

    /** O que ocupa o período no estabelecimento ou para a pessoa da conta, que podem ser nulas. O tsrange usa os índices das constraints. */
    @Query(nativeQuery = true, value = """
            SELECT * FROM schedules
            WHERE canceled_at IS NULL
              AND tsrange(starts_at, ends_at, '[)') && tsrange(:from, :until, '[)')
              AND (establishment_id = :establishmentId
                   OR (account_id = :accountId AND coalesce(person_id, account_id) = coalesce(:personId, :accountId)))
            """)
    List<Schedule> findBusy(UUID establishmentId, UUID accountId, UUID personId, LocalDateTime from, LocalDateTime until);

    /** Vale até o fim da transação. O cast existe porque o Hibernate não lê o tipo void. */
    @Query(nativeQuery = true, value = "SELECT CAST(pg_advisory_xact_lock(:scope, hashtext(CAST(:id AS text))) AS text)")
    String lock(int scope, UUID id);

    /** Repetir mantém a data do primeiro cancelamento, e só isso é aceito depois do início. */
    @Transactional
    @Modifying
    @Query("""
            UPDATE Schedule s SET s.canceledAt = coalesce(s.canceledAt, :now), s.canceledBy = coalesce(s.canceledBy, 'customer')
            WHERE s.id = :id AND s.accountId = :accountId AND (s.canceledAt IS NOT NULL OR s.startsAt > :localNow)
            """)
    int cancel(UUID id, UUID accountId, Instant now, LocalDateTime localNow);

    boolean existsByIdAndAccountId(UUID id, UUID accountId);

    @Query("SELECT s.establishmentId FROM Schedule s WHERE s.id = :id AND s.accountId = :accountId AND s.canceledAt IS NULL")
    Optional<UUID> findEstablishmentIdOfActive(UUID id, UUID accountId);

    Optional<Schedule> findByIdAndAccountIdAndCanceledAtIsNull(UUID id, UUID accountId);

    Optional<Schedule> findByIdAndEstablishmentId(UUID id, UUID establishmentId);

    @Query("""
            SELECT s FROM Schedule s
            WHERE s.establishmentId = :establishmentId AND s.canceledAt IS NULL AND s.startsAt >= :from
            ORDER BY s.startsAt, s.id
            """)
    List<Schedule> findActiveOfEstablishment(UUID establishmentId, LocalDateTime from);

    /** Zero se não é do local, se já foi cancelado ou se já começou. */
    @Transactional
    @Modifying
    @Query("""
            UPDATE Schedule s SET s.canceledAt = :now, s.canceledBy = 'owner', s.cancelReason = :reason
            WHERE s.id = :id AND s.establishmentId = :establishmentId AND s.canceledAt IS NULL AND s.startsAt > :localNow
            """)
    int cancelByOwner(UUID id, UUID establishmentId, String reason, Instant now, LocalDateTime localNow);

    @Transactional
    @Modifying
    @Query("""
            UPDATE Schedule s SET s.canceledAt = :now, s.canceledBy = 'customer'
            WHERE s.accountId = :accountId AND s.canceledAt IS NULL AND s.startsAt > :localNow
            """)
    void cancelAllOfAccount(UUID accountId, Instant now, LocalDateTime localNow);

    /** Fica só o que é do local: o serviço, o horário e a nota. */
    @Transactional
    @Modifying
    @Query("""
            UPDATE Schedule s SET s.accountId = NULL, s.personId = NULL, s.personName = NULL, s.comment = NULL, s.cancelReason = NULL
            WHERE s.accountId = :accountId
            """)
    void anonymize(UUID accountId);

    @Query("SELECT s.id FROM Schedule s WHERE s.establishmentId IN :establishmentIds AND s.canceledAt IS NULL AND s.startsAt > :localNow")
    List<UUID> findIdsToCancel(Collection<UUID> establishmentIds, LocalDateTime localNow);

    @Transactional
    @Modifying
    @Query("""
            UPDATE Schedule s SET s.canceledAt = :now, s.canceledBy = 'owner', s.cancelReason = :reason
            WHERE s.establishmentId IN :establishmentIds AND s.canceledAt IS NULL AND s.startsAt > :localNow
            """)
    void cancelAllOfEstablishments(Collection<UUID> establishmentIds, String reason, Instant now, LocalDateTime localNow);

    Page<Schedule> findByEstablishmentIdAndCommentIsNotNullOrderByStartsAtDescIdAsc(UUID establishmentId, Pageable page);

    @Query("""
            SELECT s FROM Schedule s
            WHERE s.canceledAt IS NULL AND s.remindedAt IS NULL AND s.startsAt > :now AND s.startsAt <= :until
            ORDER BY s.startsAt, s.id
            """)
    List<Schedule> findToRemind(LocalDateTime now, LocalDateTime until);

    /** Zero se o lembrete já foi marcado ou se o agendamento mudou desde que foi lido. */
    @Transactional
    @Modifying
    @Query("""
            UPDATE Schedule s SET s.remindedAt = :now
            WHERE s.id = :id AND s.startsAt = :startsAt AND s.remindedAt IS NULL AND s.canceledAt IS NULL
            """)
    int markReminded(UUID id, LocalDateTime startsAt, Instant now);

    /** Trava a linha até o fim da transação. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM Schedule s WHERE s.id = :id AND s.accountId = :accountId AND s.canceledAt IS NULL")
    Optional<Schedule> findActiveForUpdate(UUID id, UUID accountId);

}
