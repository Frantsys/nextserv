package com.unixforge.nextserv;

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
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.postgresql.PostgreSQLContainer;

import java.time.Instant;
import java.util.UUID;

/**
 * Base dos testes de integração: aplicação completa com um único PostgreSQL para toda a suíte e banco vazio antes
 * de cada teste. Os testes não são transacionais, então podem usar várias threads.
 */
@SpringBootTest
@AutoConfigureMockMvc
public abstract class IntegrationTest {

    // Sem @Container: ele pararia o banco ao fim de cada classe, e o contexto do Spring é reaproveitado entre elas
    @ServiceConnection
    static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:16");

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
    static void jwtSecret(DynamicPropertyRegistry registry) {
        registry.add("app.security.jwt.secret", () -> JWT_SECRET);
    }

    @BeforeEach
    void cleanDatabase() {
        jdbc.execute("TRUNCATE accounts, establishments, services, favorites, schedules");
    }

    /** Valor do header Authorization para a conta informada. */
    protected String bearer(UUID accountId) {
        return bearer(accountId, Instant.now().plusSeconds(3600));
    }

    protected String bearer(UUID accountId, Instant expiresAt) {
        JwtClaimsSet claims = JwtClaimsSet.builder().subject(accountId.toString()).expiresAt(expiresAt).build();

        return "Bearer " + jwtEncoder.encode(JwtEncoderParameters.from(claims)).getTokenValue();
    }

    protected UUID insertAccount(String email) {
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO accounts (id, username, email, password_hash) VALUES (?, 'Teste', ?, 'hash')", id, email);
        return id;
    }

    protected UUID insertEstablishment(String slug) {
        UUID id = UUID.randomUUID();
        jdbc.update("""
                INSERT INTO establishments (id, slug, display_name, category, city, district, street, number, zip_code,
                                            rating, latitude, longitude)
                VALUES (?, ?, ?, 'Categoria', 'Natal', 'Centro', 'Av. principal', 400, '59000-000', 4.5, -5.789, -35.208)
                """, id, slug, slug);
        return id;
    }

    protected UUID insertService(UUID establishmentId, int durationMinutes) {
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO services (id, establishment_id, name, price, duration_minutes) VALUES (?, ?, 'Serviço', 40, ?)",
                id, establishmentId, durationMinutes);
        return id;
    }

}
