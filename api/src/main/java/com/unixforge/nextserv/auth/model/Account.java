package com.unixforge.nextserv.auth.model;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "accounts")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Account {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private String username;

    private String email;

    // Nulo na conta criada pelo Google
    private String passwordHash;

    private String googleSub;

    private boolean emailVerified;

    private String phone;

    private String district;

    private boolean reminderEmail = true;

    private int tokenVersion;

    private String resetCodeHash;

    private int resetCodeAttempts;

    private Instant resetCodeSentAt;

    public Account(String username, String email, String passwordHash) {
        this.username = username;
        this.email = email;
        this.passwordHash = passwordHash;
    }

    public static Account fromGoogle(String username, String email, String googleSub) {
        Account account = new Account(username, email, null);
        account.googleSub = googleSub;
        account.emailVerified = true;
        return account;
    }

}
