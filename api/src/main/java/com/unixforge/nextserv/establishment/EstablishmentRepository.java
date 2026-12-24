package com.unixforge.nextserv.establishment;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

interface EstablishmentRepository extends Repository<Establishment, UUID>, EstablishmentCatalog {

    @EntityGraph(attributePaths = "services")
    Optional<Establishment> findById(UUID id);

    @EntityGraph(attributePaths = "services")
    List<Establishment> findByIdIn(Collection<UUID> ids);

    @Override
    @Query("""
            SELECT new com.unixforge.nextserv.establishment.BookableService(s.id, s.name, s.price, s.durationMinutes,
                   new com.unixforge.nextserv.establishment.EstablishmentSummary(e.id, e.slug, e.displayName, e.category))
            FROM Establishment e JOIN e.services s
            WHERE s.id = :serviceId
            """)
    Optional<BookableService> findService(UUID serviceId);

    @Override
    @Query("""
            SELECT new com.unixforge.nextserv.establishment.EstablishmentSummary(e.id, e.slug, e.displayName, e.category)
            FROM Establishment e
            WHERE e.id IN :establishmentIds
            """)
    List<EstablishmentSummary> findEstablishments(Collection<UUID> establishmentIds);

}
