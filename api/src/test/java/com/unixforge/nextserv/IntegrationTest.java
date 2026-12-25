package com.unixforge.nextserv;

import com.unixforge.nextserv.shared.security.TokenVersions;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.testcontainers.postgresql.PostgreSQLContainer;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

/**
 * Base dos testes de integração: aplicação completa com um único PostgreSQL para toda a suíte e banco vazio antes
 * de cada teste. Os testes não são transacionais, então podem usar várias threads.
 */
@SpringBootTest
@AutoConfigureMockMvc
// Desligados, mesmo que o .env de quem roda os testes os configure; os testes deles religam
@TestPropertySource(properties = {"spring.mail.host=", "app.google.client-id="})
public abstract class IntegrationTest {

    // Sem @Container: ele pararia o banco ao fim de cada classe, e o contexto do Spring é reaproveitado entre elas
    @ServiceConnection
    static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:16");

    protected static final String WEB_ORIGIN = "http://localhost:3000";

    private static final String JWT_SECRET = UUID.randomUUID().toString();

    static {
        POSTGRES.start();
    }

    @Autowired
    protected MockMvc mvc;

    @Autowired
    protected JdbcTemplate jdbc;

    @Autowired
    private JwtEncoder jwtEncoder;

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry registry) {
        registry.add("app.security.jwt.secret", () -> JWT_SECRET);
        registry.add("app.cors.allowed-origins", () -> WEB_ORIGIN + ",http://localhost:8081");
    }

    @BeforeEach
    void cleanDatabase() {
        jdbc.execute("TRUNCATE accounts, establishments CASCADE");
    }

    /** Valor do header Authorization para a conta informada. */
    protected String bearer(UUID accountId) {
        return bearer(accountId, Instant.now().plusSeconds(3600));
    }

    protected String bearer(UUID accountId, Instant expiresAt) {
        // Versão 0: a de toda conta que nunca trocou de senha
        JwtClaimsSet claims = JwtClaimsSet.builder().subject(accountId.toString()).expiresAt(expiresAt)
                .claim(TokenVersions.CLAIM, 0).build();

        return "Bearer " + jwtEncoder.encode(JwtEncoderParameters.from(claims)).getTokenValue();
    }

    protected UUID insertAccount(String email) {
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO accounts (id, username, email, password_hash) VALUES (?, 'Teste', ?, 'hash')", id, email);
        return id;
    }

    /** Aberto todos os dias das 8h às 18h e sem avaliações. */
    protected UUID insertEstablishment(String slug) {
        UUID id = UUID.randomUUID();
        jdbc.update("""
                INSERT INTO establishments (id, slug, display_name, category, city, district, street, number, zip_code,
                                            latitude, longitude)
                VALUES (?, ?, ?, 'Categoria', 'Natal', 'Centro', 'Av. principal', 400, '59000-000', -5.789, -35.208)
                """, id, slug, slug);
        for (int day = 1; day <= 7; day++) {
            insertOpeningHours(id, day, "08:00", "18:00");
        }
        return id;
    }

    /** {@code dayOfWeek} vai de 1 (segunda) a 7 (domingo). */
    protected void insertOpeningHours(UUID establishmentId, int dayOfWeek, String opensAt, String closesAt) {
        jdbc.update("INSERT INTO opening_hours (establishment_id, day_of_week, opens_at, closes_at) VALUES (?, ?, ?::time, ?::time)",
                establishmentId, dayOfWeek, opensAt, closesAt);
    }

    protected UUID insertService(UUID establishmentId, int durationMinutes) {
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO services (id, establishment_id, name, price, duration_minutes) VALUES (?, ?, 'Serviço', 40, ?)",
                id, establishmentId, durationMinutes);
        return id;
    }

    protected List<ResultActions> simultaneously(List<Callable<ResultActions>> requests) throws Exception {
        CountDownLatch start = new CountDownLatch(1);
        List<Future<ResultActions>> results = new ArrayList<>();

        try (ExecutorService executor = Executors.newFixedThreadPool(requests.size())) {
            for (Callable<ResultActions> request : requests) {
                results.add(executor.submit(() -> {
                    start.await();
                    return request.call();
                }));
            }
            start.countDown();
        }

        List<ResultActions> answers = new ArrayList<>();
        for (Future<ResultActions> result : results) {
            answers.add(result.get());
        }
        return answers;
    }

}
