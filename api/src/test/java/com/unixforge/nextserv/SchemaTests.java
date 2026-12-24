package com.unixforge.nextserv;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class SchemaTests extends IntegrationTest {

    private UUID ana;
    private UUID bia;
    private UUID barbearia;
    private UUID clinica;

    @BeforeEach
    void setUp() {
        ana = insertAccount("ana@x.com");
        bia = insertAccount("bia@x.com");
        barbearia = insertEstablishment("barbearia");
        clinica = insertEstablishment("clinica");
    }

    @Test
    void rejectsOverlapInTheSameEstablishment() {
        book(ana, barbearia, "09:00", "10:30");

        assertThatThrownBy(() -> book(bia, barbearia, "10:00", "11:00"))
                .isInstanceOf(DataIntegrityViolationException.class)
                .hasMessageContaining("ex_schedules_establishment_overlap");
    }

    @Test
    void rejectsOverlapForTheSameAccount() {
        book(ana, barbearia, "09:00", "10:30");

        assertThatThrownBy(() -> book(ana, clinica, "10:00", "11:00"))
                .isInstanceOf(DataIntegrityViolationException.class)
                .hasMessageContaining("ex_schedules_account_overlap");
    }

    @Test
    void acceptsAdjacentTimesAndDifferentPeopleAndPlaces() {
        book(ana, barbearia, "09:00", "10:00");
        book(ana, barbearia, "10:00", "11:00");
        book(ana, barbearia, "08:00", "09:00");
        book(bia, clinica, "09:00", "10:00");

        assertThat(count("schedules")).isEqualTo(4);
    }

    @Test
    void ignoresCanceledSchedules() {
        book(ana, barbearia, "09:00", "10:00");
        jdbc.update("UPDATE schedules SET canceled_at = now()");

        book(ana, barbearia, "09:00", "10:00");

        assertThat(count("schedules")).isEqualTo(2);
    }

    @Test
    void emailIsUniqueIgnoringCase() {
        assertThatThrownBy(() -> insertAccount("ANA@x.com"))
                .isInstanceOf(DataIntegrityViolationException.class)
                .hasMessageContaining("uk_accounts_email");
    }

    @Test
    void searchTextIgnoresCaseAndAccents() {
        assertThat(jdbc.queryForObject("SELECT search_text('SALÃO Manutenção')", String.class)).isEqualTo("salao manutencao");
    }

    @Test
    void locationIndexSurvivesAnalyzeWithoutSearchPath() {
        // O autovacuum e o pg_restore rodam com search_path vazio
        jdbc.execute("BEGIN; SET LOCAL search_path = ''; ANALYZE public.establishments; COMMIT");
    }

    @Test
    void seedDoesNotRunByDefault() {
        assertThat(jdbc.queryForObject("SELECT count(*) FROM databasechangelog WHERE id LIKE '%seed%'", Long.class)).isZero();
    }

    private void book(UUID account, UUID establishment, String start, String end) {
        jdbc.update("""
                INSERT INTO schedules (id, account_id, establishment_id, service_id, service_name, service_price,
                                       service_duration_minutes, starts_at, ends_at)
                VALUES (gen_random_uuid(), ?, ?, ?, 'Serviço', 40, 60, ('2030-01-10 ' || ?)::timestamp, ('2030-01-10 ' || ?)::timestamp)
                """, account, establishment, insertService(establishment, 60), start, end);
    }

    private Long count(String table) {
        return jdbc.queryForObject("SELECT count(*) FROM " + table, Long.class);
    }

}
