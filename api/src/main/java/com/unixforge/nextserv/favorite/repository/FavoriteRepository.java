package com.unixforge.nextserv.favorite.repository;

import java.util.Collection;
import com.unixforge.nextserv.favorite.model.Favorite;
import com.unixforge.nextserv.favorite.model.FavoriteId;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

public interface FavoriteRepository extends Repository<Favorite, FavoriteId> {

    @Query("SELECT f.id.establishmentId FROM Favorite f WHERE f.id.accountId = :accountId ORDER BY f.id.establishmentId")
    List<UUID> findEstablishmentIds(UUID accountId);

    // ON CONFLICT: repetir ou enviar em paralelo não pode falhar
    @Transactional
    @Modifying
    @Query(nativeQuery = true, value = """
            INSERT INTO favorites (account_id, establishment_id) VALUES (:accountId, :establishmentId)
            ON CONFLICT DO NOTHING
            """)
    void insert(UUID accountId, UUID establishmentId);

    @Transactional
    @Modifying
    @Query("DELETE FROM Favorite f WHERE f.id.accountId = :accountId AND f.id.establishmentId = :establishmentId")
    void delete(UUID accountId, UUID establishmentId);

    @Transactional
    @Modifying
    @Query("DELETE FROM Favorite f WHERE f.id.accountId = :accountId")
    void deleteOfAccount(UUID accountId);

    @Transactional
    @Modifying
    @Query("DELETE FROM Favorite f WHERE f.id.establishmentId IN :establishmentIds")
    void deleteOfEstablishments(Collection<UUID> establishmentIds);

}
