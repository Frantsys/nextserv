package com.unixforge.nextserv.auth.repository;

import com.unixforge.nextserv.auth.model.Account;
import com.unixforge.nextserv.shared.account.AccountContact;
import com.unixforge.nextserv.shared.account.AccountDirectory;
import com.unixforge.nextserv.shared.security.TokenVersions;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AccountRepository extends JpaRepository<Account, UUID>, TokenVersions, AccountDirectory {

    // lower() dos dois lados para usar o índice uk_accounts_email
    @Query("SELECT a FROM Account a WHERE lower(a.email) = lower(:email)")
    Optional<Account> findByEmail(String email);

    Optional<Account> findByGoogleSub(String googleSub);

    @Override
    @Query("SELECT a.tokenVersion FROM Account a WHERE a.id = :accountId")
    Optional<Integer> findTokenVersion(UUID accountId);

    @Override
    @Query("""
            SELECT new com.unixforge.nextserv.shared.account.AccountContact(a.id, a.username, a.email)
            FROM Account a WHERE a.id IN :accountIds
            """)
    List<AccountContact> findContacts(Collection<UUID> accountIds);

    /** Troca o código da conta, a não ser que o anterior tenha saído depois de {@code lastSent}. */
    @Transactional
    @Modifying
    @Query("""
            UPDATE Account a SET a.resetCodeHash = :codeHash, a.resetCodeAttempts = 0, a.resetCodeSentAt = :now
            WHERE a.id = :id AND (a.resetCodeSentAt IS NULL OR a.resetCodeSentAt <= :lastSent)
            """)
    int saveResetCode(UUID id, String codeHash, Instant now, Instant lastSent);

    /** Zero se não há código, se ele saiu até {@code expired} ou se as tentativas acabaram. */
    @Transactional
    @Modifying
    @Query("""
            UPDATE Account a SET a.resetCodeAttempts = a.resetCodeAttempts + 1
            WHERE lower(a.email) = lower(:email) AND a.resetCodeHash IS NOT NULL
              AND a.resetCodeAttempts < :maxAttempts AND a.resetCodeSentAt > :expired
            """)
    int countResetAttempt(String email, int maxAttempts, Instant expired);

    /** Gasta o código e derruba os tokens já emitidos. O código chegou por email, então o email é da pessoa. */
    @Transactional
    @Modifying
    @Query("""
            UPDATE Account a SET a.passwordHash = :passwordHash, a.tokenVersion = a.tokenVersion + 1,
                a.emailVerified = true, a.resetCodeHash = NULL
            WHERE a.id = :id AND a.resetCodeHash = :codeHash
            """)
    int changePassword(UUID id, String codeHash, String passwordHash);

    /**
     * Liga a conta do email ao usuário do Google. Sem email verificado, quem criou a conta pode não ser o dono do email:
     * a senha é apagada e os tokens caem.
     */
    @Transactional
    @Modifying
    @Query("""
            UPDATE Account a SET a.googleSub = :googleSub, a.emailVerified = true,
                a.passwordHash = CASE WHEN a.emailVerified = true THEN a.passwordHash ELSE NULL END,
                a.tokenVersion = CASE WHEN a.emailVerified = true THEN a.tokenVersion ELSE a.tokenVersion + 1 END
            WHERE lower(a.email) = lower(:email) AND a.googleSub IS NULL
            """)
    int linkGoogle(String email, String googleSub);

}
