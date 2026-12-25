package com.unixforge.nextserv.auth.service;

import com.unixforge.nextserv.auth.dto.AccountResponse;
import com.unixforge.nextserv.auth.dto.LoginRequest;
import com.unixforge.nextserv.auth.dto.RegisterRequest;
import com.unixforge.nextserv.auth.dto.TokenResponse;
import com.unixforge.nextserv.auth.model.Account;
import com.unixforge.nextserv.auth.repository.AccountRepository;
import com.unixforge.nextserv.shared.exception.ConflictException;
import com.unixforge.nextserv.shared.security.TokenVersions;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

// Sem @Transactional: o BCrypt é lento e não deve segurar uma conexão do banco
@Service
public class AuthService {

    private final AccountRepository accounts;
    private final PasswordEncoder passwordEncoder;
    private final JwtEncoder jwtEncoder;
    private final Clock clock;
    private final Duration tokenExpiration;
    private final String unknownAccountHash;

    public AuthService(AccountRepository accounts, PasswordEncoder passwordEncoder, JwtEncoder jwtEncoder, Clock clock,
                @Value("${app.security.jwt.expiration}") Duration tokenExpiration) {
        this.accounts = accounts;
        this.passwordEncoder = passwordEncoder;
        this.jwtEncoder = jwtEncoder;
        this.clock = clock;
        this.tokenExpiration = tokenExpiration;
        this.unknownAccountHash = passwordEncoder.encode(UUID.randomUUID().toString());
    }

    public AccountResponse register(RegisterRequest request) {
        Account account = new Account(request.username(), request.email(), passwordEncoder.encode(request.password()));

        try {
            return AccountResponse.from(accounts.saveAndFlush(account));
        } catch (DataIntegrityViolationException ex) {
            // Só a constraint decide, o que também cobre dois cadastros simultâneos
            if (String.valueOf(ex.getMessage()).contains("uk_accounts_email")) {
                throw new ConflictException("Este email já está cadastrado");
            }
            throw ex;
        }
    }

    public TokenResponse login(LoginRequest request) {
        Account account = accounts.findByEmail(request.email()).orElse(null);

        String passwordHash = account == null ? null : account.getPasswordHash();

        // O BCrypt roda mesmo sem conta ou sem senha, para o tempo de resposta não revelar se o email existe
        boolean matches = passwordEncoder.matches(request.password(), passwordHash == null ? unknownAccountHash : passwordHash);

        // matches() trunca em 72 bytes e aceitaria a senha certa seguida de qualquer coisa
        boolean tooLong = request.password().getBytes(StandardCharsets.UTF_8).length > RegisterRequest.MAX_PASSWORD_BYTES;

        if (passwordHash == null || !matches || tooLong) {
            throw new BadCredentialsException("Email ou senha inválidos");
        }

        return issueToken(account);
    }

    public AccountResponse me(UUID accountId) {
        return accounts.findById(accountId).map(AccountResponse::from)
                .orElseThrow(() -> new InvalidBearerTokenException("A conta do token não existe mais"));
    }

    TokenResponse issueToken(Account account) {
        Instant now = clock.instant();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .subject(account.getId().toString())
                .claim(TokenVersions.CLAIM, account.getTokenVersion())
                .issuedAt(now)
                .expiresAt(now.plus(tokenExpiration))
                .build();

        return new TokenResponse("Bearer", jwtEncoder.encode(JwtEncoderParameters.from(claims)).getTokenValue());
    }

}
