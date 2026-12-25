package com.unixforge.nextserv.auth.repository;

import com.unixforge.nextserv.auth.model.Account;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;
import java.util.UUID;

public interface AccountRepository extends JpaRepository<Account, UUID> {

    // lower() dos dois lados para usar o índice uk_accounts_email
    @Query("SELECT a FROM Account a WHERE lower(a.email) = lower(:email)")
    Optional<Account> findByEmail(String email);

}
