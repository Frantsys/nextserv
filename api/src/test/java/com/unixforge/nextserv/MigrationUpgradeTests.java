package com.unixforge.nextserv;

import liquibase.Contexts;
import liquibase.LabelExpression;
import liquibase.Liquibase;
import liquibase.changelog.ChangeSet;
import liquibase.database.jvm.JdbcConnection;
import liquibase.resource.ClassLoaderResourceAccessor;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.SingleConnectionDataSource;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

import java.sql.DriverManager;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

// Banco próprio, parado na versão anterior aos horários de funcionamento e às avaliações
@Testcontainers
class MigrationUpgradeTests {

    private static final LabelExpression NO_LABELS = new LabelExpression();

    @Container
    static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:16");

    @Test
    void existingEstablishmentsKeepOpenAndExamplesCanComeLater() throws Exception {
        try (var connection = DriverManager.getConnection(
                POSTGRES.getJdbcUrl(), POSTGRES.getUsername(), POSTGRES.getPassword());
             var liquibase = new Liquibase("db/changelog/db.changelog-master.yaml",
                     new ClassLoaderResourceAccessor(), new JdbcConnection(connection))) {
            Contexts dev = new Contexts("main,dev");
            int before = (int) liquibase.listUnrunChangeSets(dev, NO_LABELS).stream()
                    .map(ChangeSet::getId).takeWhile(id -> id.compareTo("007") < 0).count();
            liquibase.update(before, dev, NO_LABELS);

            JdbcTemplate jdbc = new JdbcTemplate(new SingleConnectionDataSource(connection, true));
            jdbc.update("""
                    INSERT INTO establishments (id, slug, display_name, category, city, district, street, number, zip_code,
                                                rating, latitude, longitude)
                    VALUES (gen_random_uuid(), 'antigo', 'Antigo', 'Categoria', 'Natal', 'Centro', 'Rua', 1, '59000-000', 4.3, -5.7, -35.2)
                    """);

            jdbc.update("INSERT INTO accounts (id, username, email, password_hash) VALUES (gen_random_uuid(), 'Ana', 'ana@x.com', 'hash')");
            jdbc.update("""
                    INSERT INTO schedules (id, account_id, establishment_id, service_id, service_name, service_price,
                                           service_duration_minutes, starts_at, ends_at, canceled_at)
                    SELECT gen_random_uuid(), a.id, s.establishment_id, s.id, s.name, s.price, 30, day, day + interval '30 min',
                           CASE WHEN day = '2026-01-02' THEN now() END
                    FROM accounts a, (SELECT * FROM services LIMIT 1) s,
                         (VALUES (timestamp '2026-01-01'), (timestamp '2026-01-02')) days (day)
                    """);

            // Primeiro sem o perfil dev, depois com ele
            liquibase.update(new Contexts("main"), NO_LABELS);
            liquibase.update(dev, NO_LABELS);

            assertThat(jdbc.queryForList("""
                    SELECT concat_ws(' ', e.slug, count(*), min(h.opens_at), max(h.closes_at), e.rating_count)
                    FROM establishments e JOIN opening_hours h ON h.establishment_id = e.id
                    GROUP BY e.id
                    ORDER BY e.slug
                    """, String.class))
                    .containsExactly("antigo 7 08:00:00 18:00:00 0", "barbearia 6 08:00:00 20:00:00 40",
                            "clinica 10 08:00:00 18:00:00 30", "pet-shop 7 08:00:00 18:00:00 20", "salao 5 10:00:00 19:00:00 50");
            assertThat(jdbc.queryForList("SELECT canceled_by FROM schedules ORDER BY starts_at", String.class))
                    .containsExactly(null, "customer");
            // A trava de horários trocada continua valendo para quem já tinha agendamentos
            assertThatThrownBy(() -> jdbc.update("""
                    INSERT INTO schedules (id, account_id, establishment_id, service_id, service_name, service_price,
                                           service_duration_minutes, starts_at, ends_at)
                    SELECT gen_random_uuid(), account_id, e.id, service_id, 'Outro', 1, 30, starts_at, ends_at
                    FROM schedules, (SELECT id FROM establishments WHERE slug = 'antigo') e WHERE canceled_at IS NULL
                    """)).hasMessageContaining("ex_schedules_account_overlap");
        }
    }

}
