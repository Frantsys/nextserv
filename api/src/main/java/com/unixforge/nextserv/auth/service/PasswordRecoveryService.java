package com.unixforge.nextserv.auth.service;

import com.unixforge.nextserv.auth.dto.ResetPasswordRequest;
import com.unixforge.nextserv.auth.dto.TokenResponse;
import com.unixforge.nextserv.auth.model.Account;
import com.unixforge.nextserv.auth.repository.AccountRepository;
import com.unixforge.nextserv.shared.exception.InvalidFieldException;
import com.unixforge.nextserv.shared.exception.ServiceUnavailableException;
import com.unixforge.nextserv.shared.mail.Mailer;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.UUID;

// Sem @Transactional, como em AuthService: cada passo é um UPDATE só, que confere e grava de uma vez
@Service
@RequiredArgsConstructor
public class PasswordRecoveryService {

    private static final Duration CODE_VALIDITY = Duration.ofMinutes(15);
    private static final Duration RESEND_INTERVAL = Duration.ofMinutes(1);
    private static final int MAX_ATTEMPTS = 5;

    private final SecureRandom random = new SecureRandom();
    private final AccountRepository accounts;
    private final AuthService authService;
    private final PasswordEncoder passwordEncoder;
    private final SecretKey serverKey;
    private final Clock clock;
    private final Mailer mailer;

    public boolean isAvailable() {
        return mailer.isAvailable();
    }

    /** Volta antes de procurar a conta: nem o tempo da resposta revela se ela existe. */
    public void forgot(String email) {
        requireAvailable();

        mailer.later("O código de recuperação de senha", () -> accounts.findByEmail(email).ifPresent(this::sendCode));
    }

    public TokenResponse reset(ResetPasswordRequest request) {
        requireAvailable();

        // Conta a tentativa antes de comparar: assim nem chamadas simultâneas passam do limite
        if (accounts.countResetAttempt(request.email(), MAX_ATTEMPTS, clock.instant().minus(CODE_VALIDITY)) == 0) {
            throw invalidCode();
        }

        Account account = accounts.findByEmail(request.email()).orElseThrow(PasswordRecoveryService::invalidCode);
        String codeHash = hash(account.getId(), request.code());

        if (!MessageDigest.isEqual(codeHash.getBytes(StandardCharsets.US_ASCII),
                String.valueOf(account.getResetCodeHash()).getBytes(StandardCharsets.US_ASCII))) {
            throw invalidCode();
        }

        // O código some junto com a troca: de duas chamadas com o mesmo código, só uma muda a senha
        if (accounts.changePassword(account.getId(), codeHash, passwordEncoder.encode(request.password())) == 0) {
            throw invalidCode();
        }

        return accounts.findById(account.getId()).map(authService::issueToken)
                .orElseThrow(PasswordRecoveryService::invalidCode);
    }

    private void sendCode(Account account) {
        String code = "%08d".formatted(random.nextInt(100_000_000));
        Instant now = clock.instant();

        if (accounts.saveResetCode(account.getId(), hash(account.getId(), code), now, now.minus(RESEND_INTERVAL)) == 0) {
            return;
        }

        mailer.send(account.getEmail(), "Código para trocar sua senha do NextServ", """
                Seu código para criar uma nova senha no NextServ é %s

                Ele vale por %d minutos e só pode ser usado uma vez.

                Se você não pediu a troca, ignore este email: sua senha continua a mesma.
                """.formatted(code, CODE_VALIDITY.toMinutes()));
    }

    /** HMAC com a chave do servidor: quem tiver só o banco não descobre os 8 dígitos testando todos. */
    private String hash(UUID accountId, String code) {
        try {
            Mac mac = Mac.getInstance(serverKey.getAlgorithm());
            mac.init(serverKey);
            return HexFormat.of().formatHex(
                    mac.doFinal(("password-reset:" + accountId + ":" + code).getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException ex) {
            throw new IllegalStateException(ex);
        }
    }

    private void requireAvailable() {
        if (!isAvailable()) {
            throw new ServiceUnavailableException("A recuperação de senha não está disponível neste servidor");
        }
    }

    private static InvalidFieldException invalidCode() {
        return new InvalidFieldException("code", ResetPasswordRequest.INVALID_CODE);
    }

}
