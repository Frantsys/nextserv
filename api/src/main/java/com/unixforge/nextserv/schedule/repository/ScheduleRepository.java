package com.unixforge.nextserv.schedule.repository;

import com.unixforge.nextserv.schedule.model.Schedule;
import jakarta.persistence.LockModeType;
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
            WHERE s.accountId = :accountId AND s.canceledAt IS NULL AND s.startsAt >= :from AND s.startsAt < :until
            ORDER BY s.startsAt, s.id
            """)
    List<Schedule> findActive(UUID accountId, LocalDateTime from, LocalDateTime until);

    /** O que ocupa o período no estabelecimento ou para a conta, que pode ser nula. O tsrange usa os índices das constraints. */
    @Query(nativeQuery = true, value = """
            SELECT * FROM schedules
            WHERE canceled_at IS NULL
              AND tsrange(starts_at, ends_at, '[)') && tsrange(:from, :until, '[)')
              AND (establishment_id = :establishmentId OR account_id = :accountId)
            """)
    List<Schedule> findBusy(UUID establishmentId, UUID accountId, LocalDateTime from, LocalDateTime until);

    /** Vale até o fim da transação. O cast existe porque o Hibernate não lê o tipo void. */
    @Query(nativeQuery = true, value = "SELECT CAST(pg_advisory_xact_lock(:scope, hashtext(CAST(:id AS text))) AS text)")
    String lock(int scope, UUID id);

    /** Repetir mantém a data do primeiro cancelamento, e só isso é aceito depois do início. */
    @Transactional
    @Modifying
    @Query("""
            UPDATE Schedule s SET s.canceledAt = coalesce(s.canceledAt, :now)
            WHERE s.id = :id AND s.accountId = :accountId AND (s.canceledAt IS NOT NULL OR s.startsAt > :localNow)
            """)
    int cancel(UUID id, UUID accountId, Instant now, LocalDateTime localNow);

    boolean existsByIdAndAccountId(UUID id, UUID accountId);

    /** Trava a linha até o fim da transação. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM Schedule s WHERE s.id = :id AND s.accountId = :accountId AND s.canceledAt IS NULL")
    Optional<Schedule> findActiveForUpdate(UUID id, UUID accountId);

}
