package com.unixforge.nextserv;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

import static org.assertj.core.api.Assertions.assertThat;

// Banco próprio: o seed não pode entrar no banco compartilhado de IntegrationTest
@SpringBootTest(properties = "app.security.jwt.secret=${random.uuid}")
@ActiveProfiles("dev")
@Testcontainers
class DevSeedTests {

    @Container
    @ServiceConnection
    static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:16");

    @Autowired
    private JdbcTemplate jdbc;

    @Test
    void devProfileLoadsTheFourEstablishmentsOfTheApp() {
        assertThat(jdbc.queryForList("""
                SELECT e.slug || ' ' || s.duration_minutes || ' '
                       || round(earth_distance(ll_to_earth(latitude, longitude), ll_to_earth(-5.7890, -35.2080)))
                FROM establishments e JOIN services s ON s.establishment_id = e.id
                ORDER BY e.id
                """, String.class))
                .containsExactly("barbearia 40 14", "clinica 60 100", "salao 60 350", "pet-shop 90 1200");
    }

}
