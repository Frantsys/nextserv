package com.unixforge.nextserv.auth;

import com.unixforge.nextserv.shared.ConflictException;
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
class AuthService {

    /** O BCrypt ignora o que passa disso. */
    static final int MAX_PASSWORD_BYTES = 72;

    private final AccountRepository accounts;
    private final PasswordEncoder passwordEncoder;
    private final JwtEncoder jwtEncoder;
    private final Clock clock;
    private final Duration tokenExpiration;
    private final String unknownAccountHash;

    AuthService(AccountRepository accounts, PasswordEncoder passwordEncoder, JwtEncoder jwtEncoder, Clock clock,
                @Value("${app.security.jwt.expiration}") Duration tokenExpiration) {
        this.accounts = accounts;
        this.passwordEncoder = passwordEncoder;
        this.jwtEncoder = jwtEncoder;
        this.clock = clock;
        this.tokenExpiration = tokenExpiration;
        this.unknownAccountHash = passwordEncoder.encode(UUID.randomUUID().toString());
    }

    AccountResponse register(RegisterRequest request) {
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

    TokenResponse login(LoginRequest request) {
        Account account = accounts.findByEmail(request.email()).orElse(null);

        // O BCrypt roda mesmo sem conta, para o tempo de resposta não revelar se o email existe
        boolean matches = passwordEncoder.matches(request.password(),
                account == null ? unknownAccountHash : account.getPasswordHash());

        // matches() trunca em 72 bytes e aceitaria a senha certa seguida de qualquer coisa
        boolean tooLong = request.password().getBytes(StandardCharsets.UTF_8).length > MAX_PASSWORD_BYTES;

        if (account == null || !matches || tooLong) {
            throw new BadCredentialsException("Credenciais inválidas");
        }

        return new TokenResponse("Bearer", issueToken(account.getId()));
    }

    AccountResponse me(UUID accountId) {
        return accounts.findById(accountId).map(AccountResponse::from)
                .orElseThrow(() -> new InvalidBearerTokenException("A conta do token não existe mais"));
    }

    private String issueToken(UUID accountId) {
        Instant now = clock.instant();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .subject(accountId.toString())
                .issuedAt(now)
                .expiresAt(now.plus(tokenExpiration))
                .build();

        return jwtEncoder.encode(JwtEncoderParameters.from(claims)).getTokenValue();
    }

}
