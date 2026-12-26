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
                SELECT e.city || ' ' || e.slug || ' ' || s.duration_minutes || ' '
                       || round(earth_distance(ll_to_earth(latitude, longitude), ll_to_earth(-7.0244, -37.2800)))
                FROM establishments e JOIN services s ON s.establishment_id = e.id
                ORDER BY e.id
                """, String.class))
                .containsExactly("Patos barbearia 40 14", "Patos clinica 60 100", "Patos salao 60 350", "Patos pet-shop 90 1200");
    }

    @Test
    void eachExampleHasItsOwnOpeningHoursAndRating() {
        // Dias abertos, períodos na semana, média e avaliações; o CHECK do banco garante que a média bate com a soma
        assertThat(jdbc.queryForList("""
                SELECT concat_ws(' ', e.slug, count(DISTINCT h.day_of_week), count(*), e.rating, e.rating_count)
                FROM establishments e JOIN opening_hours h ON h.establishment_id = e.id
                GROUP BY e.id
                ORDER BY e.id
                """, String.class))
                .containsExactly("barbearia 6 6 4.9 40", "clinica 5 10 4.7 30", "salao 5 5 4.6 50", "pet-shop 7 7 4.5 20");
    }

}
