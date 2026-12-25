package com.unixforge.nextserv.establishment.repository;

import com.unixforge.nextserv.establishment.BookableService;
import com.unixforge.nextserv.establishment.EstablishmentSummary;
import com.unixforge.nextserv.establishment.model.Establishment;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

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

}
