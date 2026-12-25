package com.unixforge.nextserv.establishment.repository;

import com.unixforge.nextserv.establishment.BookableService;
import com.unixforge.nextserv.establishment.EstablishmentSummary;
import com.unixforge.nextserv.establishment.OpeningPeriod;
import com.unixforge.nextserv.establishment.model.Establishment;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface EstablishmentRepository extends Repository<Establishment, UUID> {

    @EntityGraph(attributePaths = "services")
    Optional<Establishment> findById(UUID id);

    @EntityGraph(attributePaths = "services")
    List<Establishment> findByIdIn(Collection<UUID> ids);

    @Query("""
            SELECT new com.unixforge.nextserv.establishment.BookableService(s.id, s.name, s.price, s.durationMinutes,
                   new com.unixforge.nextserv.establishment.EstablishmentSummary(e.id, e.slug, e.displayName, e.category))
            FROM Establishment e JOIN e.services s
            WHERE s.id = :serviceId
            """)
    Optional<BookableService> findService(UUID serviceId);

    @Query("""
            SELECT new com.unixforge.nextserv.establishment.EstablishmentSummary(e.id, e.slug, e.displayName, e.category)
            FROM Establishment e
            WHERE e.id IN :establishmentIds
            """)
    List<EstablishmentSummary> findEstablishments(Collection<UUID> establishmentIds);

    @Query(nativeQuery = true, value = """
            SELECT day + opens_at AS opensAt, day + closes_at AS closesAt
            FROM (SELECT cast(:from AS date) + n AS day
                  FROM generate_series(0, cast(:to AS date) - cast(:from AS date)) n) days
            JOIN opening_hours ON day_of_week = extract(isodow FROM day)
            WHERE establishment_id = :establishmentId
            ORDER BY 1
            """)
    List<OpeningPeriod> findOpeningPeriods(UUID establishmentId, LocalDate from, LocalDate to);

    /** O próprio UPDATE soma, então avaliações simultâneas não se perdem. */
    @Transactional
    @Modifying
    @Query(nativeQuery = true, value = """
            UPDATE establishments
            SET rating_sum = rating_sum + :stars, rating_count = rating_count + :count,
                rating = round(cast(rating_sum + :stars AS numeric) / (rating_count + :count), 1)
            WHERE id = :id
            """)
    void addRating(UUID id, int stars, int count);

}
