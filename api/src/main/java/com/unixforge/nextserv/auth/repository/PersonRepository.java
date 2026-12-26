package com.unixforge.nextserv.auth.repository;

import com.unixforge.nextserv.auth.model.Person;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PersonRepository extends JpaRepository<Person, UUID> {

    List<Person> findByAccountIdOrderByNameAscIdAsc(UUID accountId);

    int countByAccountId(UUID accountId);

    Optional<Person> findByIdAndAccountId(UUID id, UUID accountId);

    @Transactional
    @Modifying
    @Query("DELETE FROM Person p WHERE p.id = :id AND p.accountId = :accountId")
    int delete(UUID id, UUID accountId);

}
