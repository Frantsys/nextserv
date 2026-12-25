package com.unixforge.nextserv.auth.service;

import com.unixforge.nextserv.auth.dto.ResetPasswordRequest;
import com.unixforge.nextserv.auth.dto.TokenResponse;
import com.unixforge.nextserv.auth.model.Account;
import com.unixforge.nextserv.auth.repository.AccountRepository;
import com.unixforge.nextserv.shared.exception.InvalidFieldException;
import com.unixforge.nextserv.shared.exception.ServiceUnavailableException;
import jakarta.annotation.PreDestroy;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.NestedExceptionUtils;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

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
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;

// Sem @Transactional, como em AuthService: cada passo é um UPDATE só, que confere e grava de uma vez
@Slf4j
@Service
public class PasswordRecoveryService {

    private static final Duration CODE_VALIDITY = Duration.ofMinutes(15);
    private static final Duration RESEND_INTERVAL = Duration.ofMinutes(1);
    private static final int MAX_ATTEMPTS = 5;

    // Poucos envios por vez e fila com limite: SMTP lento não pode tomar as conexões do banco nem a memória
    private final ExecutorService mailExecutor = new ThreadPoolExecutor(4, 4, 0, TimeUnit.SECONDS, new ArrayBlockingQueue<>(100));
    private final SecureRandom random = new SecureRandom();
    private final AccountRepository accounts;
    private final AuthService authService;
    private final PasswordEncoder passwordEncoder;
    private final SecretKey serverKey;
    private final Clock clock;
    private final JavaMailSenderImpl mailSender;
    private final String mailFrom;
    private final boolean available;

    public PasswordRecoveryService(AccountRepository accounts, AuthService authService, PasswordEncoder passwordEncoder,
                SecretKey serverKey, Clock clock, JavaMailSenderImpl mailSender,
                @Value("${spring.mail.host}") String mailHost, @Value("${app.mail.from}") String mailFrom) {
        this.accounts = accounts;
        this.authService = authService;
        this.passwordEncoder = passwordEncoder;
        this.serverKey = serverKey;
        this.clock = clock;
        this.mailSender = mailSender;
        this.mailFrom = mailFrom;
        this.available = StringUtils.hasText(mailHost);

        // Servidor com senha: sem TLS, ela e os códigos de recuperação passariam abertos pela rede
        if (StringUtils.hasText(mailSender.getUsername())) {
            mailSender.getJavaMailProperties().put("mail.smtp.starttls.required", "true");
        }
    }

    public boolean isAvailable() {
        return available;
    }

    /** Volta antes de procurar a conta: nem o tempo da resposta revela se ela existe. */
    public void forgot(String email) {
        requireAvailable();

        try {
            mailExecutor.execute(() -> findAndSend(email));
        } catch (RejectedExecutionException ex) {
            log.error("O código de recuperação de senha não foi enviado: fila de emails cheia");
        }
    }

    private void findAndSend(String email) {
        try {
            accounts.findByEmail(email).ifPresent(this::sendCode);
        } catch (RuntimeException ex) {
            // Só o tipo do erro: a mensagem pode trazer o email
            log.error("O código de recuperação de senha não foi enviado: {}",
                    NestedExceptionUtils.getMostSpecificCause(ex).getClass().getName());
        }
    }

    /** Ao desligar, espera os emails que já foram prometidos. */
    @PreDestroy
    void close() throws InterruptedException {
        mailExecutor.shutdown();
        mailExecutor.awaitTermination(10, TimeUnit.SECONDS);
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

        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(mailFrom);
        message.setTo(account.getEmail());
        message.setSubject("Código para trocar sua senha do NextServ");
        message.setText("""
                Seu código para criar uma nova senha no NextServ é %s

                Ele vale por %d minutos e só pode ser usado uma vez.

                Se você não pediu a troca, ignore este email: sua senha continua a mesma.
                """.formatted(code, CODE_VALIDITY.toMinutes()));
        mailSender.send(message);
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
        if (!available) {
            throw new ServiceUnavailableException("A recuperação de senha não está disponível neste servidor");
        }
    }

    private static InvalidFieldException invalidCode() {
        return new InvalidFieldException("code", ResetPasswordRequest.INVALID_CODE);
    }

}
