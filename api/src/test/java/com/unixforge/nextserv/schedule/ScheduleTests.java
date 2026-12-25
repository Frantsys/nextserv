package com.unixforge.nextserv.schedule;

import com.jayway.jsonpath.JsonPath;
import com.unixforge.nextserv.IntegrationTest;
import jakarta.persistence.EntityManagerFactory;
import org.hibernate.SessionFactory;
import org.hibernate.stat.Statistics;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.json.JsonCompareMode;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.ResultActions;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.empty;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.hasSize;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Relógio fixo: terça, 10/03/2026, meio-dia em Fortaleza. */
class ScheduleTests extends IntegrationTest {

    private static final String PATH = "/v1/api/schedules";
    private static final String TODAY = "2026-03-10";
    private static final String TOMORROW = "2026-03-11";
    private static final String LAST_DAY = "2026-03-16";
    private static final String ESTABLISHMENT_CONFLICT = "Este horário já está ocupado no estabelecimento";
    private static final String ACCOUNT_CONFLICT = "Você já tem um agendamento nesse horário";

    @MockitoBean
    private Clock clock;

    @Value("${app.timezone}")
    private ZoneId zone;

    @Autowired
    private EntityManagerFactory entityManagerFactory;

    private UUID ana;
    private UUID bia;
    private UUID barbearia;
    private UUID clinica;
    private UUID corte;
    private UUID consulta;

    @BeforeEach
    void setUp() {
        when(clock.getZone()).thenReturn(zone);
        setNow("2026-03-10T15:00:00Z");
        ana = insertAccount("ana@x.com");
        bia = insertAccount("bia@x.com");
        barbearia = insertEstablishment("barbearia");
        clinica = insertEstablishment("clinica");
        corte = insertService(barbearia, 60);
        consulta = insertService(clinica, 60);
    }

    @Test
    void availabilityAnswersTheWholeWindowInTheExactJsonOfTheApp() throws Exception {
        closeEveryDay(barbearia);
        insertOpeningHours(barbearia, 3, "08:00", "10:00");
        book(bia, corte, "8:00").andExpect(status().isCreated());

        availability(null, barbearia, corte).andExpect(status().isOk()).andExpect(content().json("""
                [
                  {"day": "2026-03-11", "times": [{"start_time": "8:00", "available": false}, {"start_time": "9:00", "available": true}]},
                  {"day": "2026-03-12", "times": []},
                  {"day": "2026-03-13", "times": []},
                  {"day": "2026-03-14", "times": []},
                  {"day": "2026-03-15", "times": []},
                  {"day": "2026-03-16", "times": []},
                  {"day": "2026-03-17", "times": []}
                ]
                """, JsonCompareMode.STRICT));
    }

    // S1
    @Test
    void eachPeriodOffersEveryHourInWhichTheServiceEndsInTime() throws Exception {
        assertThat(free(null, barbearia, corte)).containsExactly(
                "8:00", "9:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00");
        assertThat(free(null, barbearia, insertService(barbearia, 40))).endsWith("17:00");
        assertThat(free(null, barbearia, insertService(barbearia, 90))).endsWith("16:00");
        assertThat(free(null, barbearia, insertService(barbearia, 600))).containsExactly("8:00");
        assertThat(free(null, barbearia, insertService(barbearia, 601))).isEmpty();
        assertThat(free(null, barbearia, insertService(barbearia, Integer.MAX_VALUE))).isEmpty();

        // Pausa de almoço: a grade recomeça na reabertura e nenhum serviço atravessa a pausa
        closeEveryDay(barbearia);
        insertOpeningHours(barbearia, 3, "08:00", "12:00");
        insertOpeningHours(barbearia, 3, "13:30", "17:00");
        assertThat(free(null, barbearia, corte)).containsExactly("8:00", "9:00", "10:00", "11:00", "13:30", "14:30", "15:30");
        assertThat(free(null, barbearia, insertService(barbearia, 90))).containsExactly("8:00", "9:00", "10:00", "13:30", "14:30", "15:30");
    }

    // S2
    @Test
    void bookedTimeIsTakenForEveryone() throws Exception {
        book(ana, insertService(barbearia, 90), "9:00").andExpect(status().isCreated());

        for (UUID account : new UUID[]{null, ana, bia}) {
            assertThat(free(account, barbearia, corte)).containsExactly(
                    "8:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00");
        }
        assertThat(free(null, clinica, consulta)).hasSize(10);
    }

    // S3
    @Test
    void ownBookingElsewhereIsTakenOnlyForThatAccount() throws Exception {
        book(ana, consulta, "9:00").andExpect(status().isCreated());

        assertThat(free(ana, barbearia, corte)).hasSize(9).doesNotContain("9:00");
        assertThat(free(bia, barbearia, corte)).hasSize(10);
        assertThat(free(null, barbearia, corte)).hasSize(10);
    }

    // S4 e S7. A virada do dia é a de Fortaleza (UTC-3), não a de UTC
    @ParameterizedTest
    @CsvSource({
            "2026-03-10T03:00:00Z, 2026-03-10, 8:00", "2026-03-10T15:00:00Z, 2026-03-10, 13:00",
            // O início das 17h ainda é futuro às 16h59min59, mas não às 17h
            "2026-03-10T19:59:59Z, 2026-03-10, 17:00", "2026-03-10T20:00:00Z, 2026-03-11, 8:00",
            // 22h30 do dia 10 em Fortaleza, já dia 11 em UTC
            "2026-03-11T01:30:00Z, 2026-03-11, 8:00",
            "2026-03-11T02:59:59Z, 2026-03-11, 8:00", "2026-03-11T03:00:00Z, 2026-03-11, 8:00"})
    void windowHasSevenDaysFromTheFirstFutureTimeInTheAppTimezone(String now, LocalDate first, String time) throws Exception {
        setNow(now);

        availability(null, barbearia, corte).andExpect(status().isOk())
                .andExpect(jsonPath("$[*].day", equalTo(first.datesUntil(first.plusDays(7)).map(LocalDate::toString).toList())))
                .andExpect(jsonPath("$[0].times[0].start_time").value(time))
                .andExpect(jsonPath("$[6].times", hasSize(10)));
    }

    @Test
    void todayStaysInTheWindowEvenIfItsLastTimeIsTaken() throws Exception {
        setNow("2026-03-10T19:30:00Z");
        book(bia, corte, TODAY, "17:00").andExpect(status().isCreated());

        assertThat(free(null, barbearia, corte, TODAY)).isEmpty();
        availability(null, barbearia, corte).andExpect(jsonPath("$[0].day").value(TODAY))
                .andExpect(jsonPath("$[0].times[0].available").value(false));
    }

    @Test
    void periodMayGoUntilMidnight() throws Exception {
        closeEveryDay(barbearia);
        insertOpeningHours(barbearia, 2, "21:30", "24:00");
        insertOpeningHours(barbearia, 3, "00:00", "02:00");
        // 22h em Fortaleza
        setNow("2026-03-11T01:00:00Z");

        assertThat(free(null, barbearia, corte, TODAY)).containsExactly("22:30");
        assertThat(free(null, barbearia, insertService(barbearia, 90), TODAY)).containsExactly("22:30");
        assertThat(free(null, barbearia, insertService(barbearia, 91), TODAY)).isEmpty();

        book(ana, insertService(barbearia, 90), TODAY, "22:30").andExpect(status().isCreated())
                .andExpect(jsonPath("$.day").value(TODAY)).andExpect(jsonPath("$.end_time").value("0:00"))
                .andExpect(jsonPath("$.state").value("pending"));
        assertThat(free(null, barbearia, corte)).containsExactly("0:00", "1:00");
    }

    @Test
    void createAcceptsExactlyTheListedTimes() throws Exception {
        closeEveryDay(barbearia);
        insertOpeningHours(barbearia, 2, "08:00", "18:00");
        insertOpeningHours(barbearia, 3, "08:00", "12:00");
        insertOpeningHours(barbearia, 3, "13:30", "18:00");
        insertOpeningHours(barbearia, 5, "20:00", "24:00");
        insertOpeningHours(barbearia, 6, "00:00", "02:30");
        List<String> listed = new ArrayList<>();
        List<String> accepted = new ArrayList<>();

        for (LocalDate day = LocalDate.parse("2026-03-09"); day.isBefore(LocalDate.parse("2026-03-19")); day = day.plusDays(1)) {
            for (String time : free(null, barbearia, corte, day.toString())) {
                listed.add(day + " " + time);
            }
            for (int minutes = 0; minutes < 24 * 60; minutes += 30) {
                String time = "%d:%02d".formatted(minutes / 60, minutes % 60);
                int status = statusOf(book(ana, corte, day.toString(), time));
                assertThat(status).isIn(201, 400);
                if (status == 201) {
                    accepted.add(day + " " + time);
                    jdbc.update("DELETE FROM schedules");
                }
            }
        }

        assertThat(listed).hasSize(5 + 8 + 4 + 2);
        assertThat(accepted).isEqualTo(listed);
    }

    @Test
    void availabilityReadsTheBookingsOfTheWindowOnce() throws Exception {
        // O serviço, os períodos e as ocupações
        expectQueries(3, () -> availability(ana, barbearia, corte).andExpect(jsonPath("$", hasSize(7))));
    }

    @Test
    void serviceMustExistAndBelongToTheEstablishment() throws Exception {
        for (ResultActions actions : List.of(
                availability(null, barbearia, consulta),
                availability(null, barbearia, UUID.randomUUID()),
                availability(null, UUID.randomUUID(), corte),
                book(ana, UUID.randomUUID(), "9:00"))) {
            actions.andExpect(status().isNotFound()).andExpect(jsonPath("$.message").value("Serviço não encontrado"));
        }
    }

    @ParameterizedTest
    @ValueSource(strings = {"2026-02-30", "2026-13-01", "11/03/2026", "x", "", "+999999999-12-31", "-999999999-01-01", "0000-01-01"})
    void invalidOrExtremeDatesAnswer400(String day) throws Exception {
        book(ana, corte, day, "9:00").andExpect(status().isBadRequest()).andExpect(jsonPath("$.status").value(400));

        if (!day.isEmpty()) {
            for (String name : List.of("from", "to")) {
                mvc.perform(as(ana, get(PATH)).param(name, day)).andExpect(status().isBadRequest());
            }
        }
    }

    // S5
    @Test
    void createAnswersTheExactJsonOfTheApp() throws Exception {
        UUID service = insertService(barbearia, 90);

        ResultActions created = book(ana, service, "8:00").andExpect(status().isCreated());

        String expected = """
                {
                  "id": "%s",
                  "day": "2026-03-11",
                  "start_time": "8:00",
                  "end_time": "9:30",
                  "service": {"id": "%s", "name": "Serviço", "price": 40.00, "duration_minutes": "90"},
                  "establishment": {"id": "%s", "slug": "barbearia", "displayName": "barbearia", "category": "Categoria"},
                  "state": "pending",
                  "cancelable": true,
                  "stars": null
                }
                """.formatted(idOf(created), service, barbearia);
        created.andExpect(content().json(expected, JsonCompareMode.STRICT));
        list(ana).andExpect(content().json("[" + expected + "]", JsonCompareMode.STRICT));
    }

    @ParameterizedTest
    @ValueSource(strings = {"8:30", "7:00", "18:00", "0:00", "17:01", "24:00", "25:00", "8", "8h", "", "-8:00", "8:00:30"})
    void timesOutOfTheGridAnswer400(String time) throws Exception {
        book(ana, corte, time).andExpect(status().isBadRequest()).andExpect(jsonPath("$.status").value(400));
        assertThat(count()).isZero();
    }

    @Test
    void bookingEndsUntilClosingTimeAndAcceptsLeadingZero() throws Exception {
        UUID longService = insertService(barbearia, 90);

        book(ana, longService, "17:00").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Horário fora da grade de atendimento"));
        book(ana, longService, "16:00").andExpect(status().isCreated()).andExpect(jsonPath("$.end_time").value("17:30"));
        book(ana, corte, "08:00").andExpect(status().isCreated()).andExpect(jsonPath("$.start_time").value("8:00"));
    }

    @Test
    void missingFieldsAreListed() throws Exception {
        create(ana, "{}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.serviceId").isString())
                .andExpect(jsonPath("$.fields.day").isString())
                .andExpect(jsonPath("$.fields.start_time").isString());
        create(ana, "{").andExpect(status().isBadRequest());
        create(ana, """
                {"serviceId": "%s", "day": "2026-03-11T23:00:00Z", "start_time": "9:00"}""".formatted(corte))
                .andExpect(status().isBadRequest());
    }

    // S6
    @Test
    void extraFieldsHaveNoEffect() throws Exception {
        create(ana, """
                {"serviceId": "%s", "day": "%s", "start_time": "9:00", "end_time": "9:01", "price": 0, "state": "done",
                 "id": "%s", "customerId": "%s", "accountId": "%s", "establishmentId": "%s"}
                """.formatted(corte, TOMORROW, UUID.randomUUID(), bia, bia, clinica))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.end_time").value("10:00"))
                .andExpect(jsonPath("$.service.price").value(40.0))
                .andExpect(jsonPath("$.state").value("pending"))
                .andExpect(jsonPath("$.establishment.id").value(barbearia.toString()));

        list(ana).andExpect(jsonPath("$", hasSize(1)));
        list(bia).andExpect(jsonPath("$", empty()));
    }

    // S8
    @Test
    void eachConflictHasItsOwnMessageAndAdjacentTimesAreAccepted() throws Exception {
        book(ana, insertService(barbearia, 90), "9:00").andExpect(status().isCreated());

        book(bia, corte, "10:00").andExpect(status().isConflict()).andExpect(jsonPath("$.message").value(ESTABLISHMENT_CONFLICT));
        book(ana, consulta, "10:00").andExpect(status().isConflict()).andExpect(jsonPath("$.message").value(ACCOUNT_CONFLICT));

        book(bia, corte, "8:00").andExpect(status().isCreated());
        book(bia, corte, "11:00").andExpect(status().isCreated());
        book(bia, corte, "12:00").andExpect(status().isCreated());
        assertThat(count()).isEqualTo(4);
    }

    // S9
    @Test
    void simultaneousBookingsOfTheSameTimeHaveOneWinner() throws Exception {
        List<Callable<ResultActions>> requests = new ArrayList<>();
        for (int i = 0; i < 40; i++) {
            UUID account = insertAccount("cliente" + i + "@x.com");
            requests.add(() -> book(account, corte, "9:00"));
        }

        expectOneWinner(requests, ESTABLISHMENT_CONFLICT);
    }

    @Test
    void simultaneousBookingsOfTheSameAccountHaveOneWinner() throws Exception {
        List<Callable<ResultActions>> requests = new ArrayList<>();
        for (int i = 0; i < 20; i++) {
            requests.add(() -> book(ana, corte, "9:00"));
            requests.add(() -> book(ana, consulta, "9:00"));
        }

        expectOneWinner(requests, null);
    }

    /** Duas contas e dois locais cruzados: a combinação em que uma inserção espera pela outra. */
    @Test
    void crossedSimultaneousBookingsNeverFail() throws Exception {
        List<Callable<ResultActions>> requests = new ArrayList<>();
        for (int i = 0; i < 10; i++) {
            for (UUID account : List.of(ana, bia)) {
                requests.add(() -> book(account, corte, "9:00"));
                requests.add(() -> book(account, consulta, "9:00"));
            }
        }

        // Cada local fica com uma conta diferente
        assertThat(simultaneously(requests).stream().map(ScheduleTests::statusOf)).containsOnly(201, 409);
        assertThat(count()).isEqualTo(2);
    }

    // S10
    @Test
    void bookingKeepsTheServiceAsItWas() throws Exception {
        book(ana, corte, "9:00");
        jdbc.update("UPDATE services SET name = 'Outro', price = 99, duration_minutes = 30");

        list(ana).andExpect(jsonPath("$[0].service.name").value("Serviço"))
                .andExpect(jsonPath("$[0].service.price").value(40.0))
                .andExpect(jsonPath("$[0].service.duration_minutes").value("60"))
                .andExpect(jsonPath("$[0].end_time").value("10:00"));
    }

    // S11
    @Test
    void listsOnlyOwnActiveBookingsInOrder() throws Exception {
        book(ana, corte, LAST_DAY, "8:00");
        book(ana, consulta, "10:00");
        book(ana, corte, "9:00");
        book(bia, corte, "15:00");
        cancel(ana, idOf(book(ana, corte, "14:00"))).andExpect(status().isNoContent());

        list(ana).andExpect(jsonPath("$[*].day", contains(TOMORROW, TOMORROW, LAST_DAY)))
                .andExpect(jsonPath("$[*].start_time", contains("9:00", "10:00", "8:00")))
                .andExpect(jsonPath("$[*].establishment.slug", contains("barbearia", "clinica", "barbearia")));

        list(ana, "from", LAST_DAY).andExpect(jsonPath("$", hasSize(1)));
        list(ana, "to", TOMORROW).andExpect(jsonPath("$", hasSize(2)));
        list(ana, "from", TOMORROW, "to", TOMORROW).andExpect(jsonPath("$", hasSize(2)));
        list(ana, "from", "2026-03-12", "to", "2026-03-15").andExpect(jsonPath("$", empty()));
        list(ana, "from", "0001-01-01", "to", "9999-12-31").andExpect(jsonPath("$", hasSize(3)));
        mvc.perform(as(ana, get(PATH)).param("from", LAST_DAY).param("to", TOMORROW)).andExpect(status().isBadRequest());
    }

    @Test
    void stateIsDoneWhenTheEndHasPassed() throws Exception {
        book(ana, corte, "9:00");

        // 9h59min59 e 10h em Fortaleza
        setNow("2026-03-11T12:59:59Z");
        list(ana).andExpect(jsonPath("$[0].state").value("pending")).andExpect(jsonPath("$[0].cancelable").value(false));
        setNow("2026-03-11T13:00:00Z");
        list(ana).andExpect(jsonPath("$[0].state").value("done"));
    }

    @Test
    void listMakesTwoQueriesForAnyNumberOfBookings() throws Exception {
        book(ana, corte, "9:00");
        book(ana, consulta, "10:00");
        book(ana, corte, "11:00");

        expectQueries(2, () -> list(ana).andExpect(jsonPath("$", hasSize(3))));
    }

    // S12
    @Test
    void cancelFreesTheTimeAndCanBeRepeated() throws Exception {
        String id = idOf(book(ana, corte, "9:00"));

        cancel(ana, id).andExpect(status().isNoContent()).andExpect(content().string(""));
        LocalDateTime canceledAt = canceledAt(id);
        setNow("2026-03-10T16:00:00Z");
        cancel(ana, id).andExpect(status().isNoContent());

        assertThat(canceledAt(id)).isNotNull().isEqualTo(canceledAt);
        list(ana).andExpect(jsonPath("$", empty()));
        assertThat(free(ana, barbearia, corte)).hasSize(10);
        book(bia, corte, "9:00").andExpect(status().isCreated());
    }

    @Test
    void bookingCanOnlyBeCanceledBeforeItStarts() throws Exception {
        String started = idOf(book(ana, corte, "9:00"));
        String canceled = idOf(book(ana, corte, "10:00"));

        // 8h59min59 e 9h em Fortaleza
        setNow("2026-03-11T11:59:59Z");
        list(ana).andExpect(jsonPath("$[0].cancelable").value(true));
        cancel(ana, canceled).andExpect(status().isNoContent());
        setNow("2026-03-11T12:00:00Z");
        list(ana).andExpect(jsonPath("$[0].cancelable").value(false));
        cancel(ana, started).andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Este agendamento já começou e não pode ser cancelado"));
        cancel(bia, started).andExpect(status().isNotFound());
        assertThat(canceledAt(started)).isNull();

        setNow("2026-03-20T15:00:00Z");
        cancel(ana, canceled).andExpect(status().isNoContent());
    }

    @Test
    void ratingIsOnlyAcceptedAfterTheEnd() throws Exception {
        String id = idOf(book(ana, corte, "9:00"));

        // 9h59min59 e 10h em Fortaleza
        setNow("2026-03-11T12:59:59Z");
        rate(ana, id, "5").andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Só é possível avaliar depois do atendimento"));
        expectRating(null, 0);
        setNow("2026-03-11T13:00:00Z");
        rate(ana, id, "5").andExpect(status().isNoContent()).andExpect(content().string(""));

        list(ana).andExpect(jsonPath("$[0].stars").value(5));
        expectRating(5.0, 1);
    }

    @Test
    void ratingAgainReplacesTheStars() throws Exception {
        String first = idOf(book(ana, corte, "9:00"));
        String second = idOf(book(ana, corte, "10:00"));
        String third = idOf(book(bia, corte, "11:00"));
        setNow("2026-03-20T15:00:00Z");

        rate(ana, first, "5");
        rate(ana, second, "4");
        rate(bia, third, "5");
        expectRating(4.7, 3);

        for (int i = 0; i < 2; i++) {
            rate(ana, first, "1").andExpect(status().isNoContent());
            expectRating(3.3, 3);
        }
        list(ana).andExpect(jsonPath("$[*].stars", contains(1, 4)));
    }

    @Test
    void ratingNeedsAnOwnActiveBookingAndOneToFiveStars() throws Exception {
        String id = idOf(book(ana, corte, "9:00"));
        String canceled = idOf(book(ana, corte, "10:00"));
        cancel(ana, canceled);
        setNow("2026-03-20T15:00:00Z");

        rate(bia, id, "5").andExpect(status().isNotFound()).andExpect(jsonPath("$.message").value("Agendamento não encontrado"));
        rate(ana, canceled, "5").andExpect(status().isNotFound());
        rate(ana, UUID.randomUUID().toString(), "5").andExpect(status().isNotFound());
        for (String stars : List.of("0", "6", "-1", "0.9", "4.5", "5.9", "99999999999", "null")) {
            rate(ana, id, stars).andExpect(status().isBadRequest()).andExpect(jsonPath("$.fields.stars").isString());
        }
        rate(ana, id, "\"x\"").andExpect(status().isBadRequest());
        rate(null, id, "5").andExpect(status().isUnauthorized());
        expectRating(null, 0);
    }

    /** Cada agendamento é avaliado três vezes ao mesmo tempo, e todos no mesmo local. */
    @Test
    void simultaneousRatingsCountEachBookingOnce() throws Exception {
        List<Callable<ResultActions>> requests = new ArrayList<>();
        for (int hour = 8; hour < 18; hour++) {
            String id = idOf(book(ana, corte, hour + ":00"));
            for (String stars : List.of("1", "3", "5")) {
                requests.add(() -> rate(ana, id, stars));
            }
        }
        setNow("2026-03-20T15:00:00Z");

        assertThat(simultaneously(requests).stream().map(ScheduleTests::statusOf)).containsOnly(204);
        assertThat(jdbc.queryForMap("SELECT rating_count, rating_sum FROM establishments WHERE id = ?", barbearia))
                .containsEntry("rating_count", 10)
                .containsEntry("rating_sum", jdbc.queryForObject("SELECT sum(stars) FROM schedules", Integer.class));
    }

    @Test
    void bookingOfAnotherAccountLooksMissing() throws Exception {
        String id = idOf(book(ana, corte, "9:00"));

        for (String target : List.of(id, UUID.randomUUID().toString())) {
            cancel(bia, target).andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.message").value("Agendamento não encontrado"));
        }
        cancel(ana, "1").andExpect(status().isBadRequest());
        list(ana).andExpect(jsonPath("$", hasSize(1)));
    }

    @Test
    void schedulesNeedATokenOfAnExistingAccount() throws Exception {
        mvc.perform(get(PATH)).andExpect(status().isUnauthorized());
        mvc.perform(post(PATH)).andExpect(status().isUnauthorized());
        mvc.perform(delete(PATH + "/" + UUID.randomUUID())).andExpect(status().isUnauthorized());

        book(UUID.randomUUID(), corte, "9:00").andExpect(status().isUnauthorized()).andExpect(jsonPath("$.status").value(401));
    }

    private void setNow(String instant) {
        when(clock.instant()).thenReturn(Instant.parse(instant));
    }

    private static MockHttpServletRequestBuilder params(MockHttpServletRequestBuilder request, String... params) {
        for (int i = 0; i < params.length; i += 2) {
            request.param(params[i], params[i + 1]);
        }
        return request;
    }

    private MockHttpServletRequestBuilder as(UUID account, MockHttpServletRequestBuilder request) {
        return account == null ? request : request.header("Authorization", bearer(account));
    }

    private void closeEveryDay(UUID establishment) {
        jdbc.update("DELETE FROM opening_hours WHERE establishment_id = ?", establishment);
    }

    private ResultActions availability(UUID account, UUID establishment, UUID service) throws Exception {
        return mvc.perform(as(account, get("/v1/api/establishments/" + establishment + "/availability"))
                .param("serviceId", service.toString()));
    }

    /** Os inícios livres do dia. */
    private List<String> free(UUID account, UUID establishment, UUID service, String day) throws Exception {
        String body = availability(account, establishment, service).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$[?(@.day == '%s')].times[?(@.available == true)].start_time".formatted(day));
    }

    private List<String> free(UUID account, UUID establishment, UUID service) throws Exception {
        return free(account, establishment, service, TOMORROW);
    }

    private ResultActions create(UUID account, String json) throws Exception {
        return mvc.perform(as(account, post(PATH)).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private ResultActions book(UUID account, UUID service, String day, String time) throws Exception {
        return create(account, """
                {"serviceId": "%s", "day": "%s", "start_time": "%s"}""".formatted(service, day, time));
    }

    private ResultActions book(UUID account, UUID service, String time) throws Exception {
        return book(account, service, TOMORROW, time);
    }

    private ResultActions list(UUID account, String... params) throws Exception {
        return mvc.perform(params(as(account, get(PATH)), params)).andExpect(status().isOk());
    }

    private ResultActions cancel(UUID account, String id) throws Exception {
        return mvc.perform(as(account, delete(PATH + "/" + id)));
    }

    private ResultActions rate(UUID account, String id, String stars) throws Exception {
        return mvc.perform(as(account, put(PATH + "/" + id + "/rating"))
                .contentType(MediaType.APPLICATION_JSON).content("{\"stars\": " + stars + "}"));
    }

    private void expectRating(Double rating, int count) throws Exception {
        mvc.perform(get("/v1/api/establishments/" + barbearia))
                .andExpect(jsonPath("$.rating").value(rating)).andExpect(jsonPath("$.rating_count").value(count));
    }

    private void expectQueries(int count, Callable<ResultActions> request) throws Exception {
        Statistics statistics = entityManagerFactory.unwrap(SessionFactory.class).getStatistics();
        statistics.setStatisticsEnabled(true);
        try {
            statistics.clear();
            request.call();
            // Mais uma: toda requisição com token confere a versão dele
            assertThat(statistics.getPrepareStatementCount()).isEqualTo(count + 1);
        } finally {
            statistics.setStatisticsEnabled(false);
        }
    }

    private static String idOf(ResultActions created) throws Exception {
        return JsonPath.read(created.andExpect(status().isCreated()).andReturn().getResponse().getContentAsString(), "$.id");
    }

    private static int statusOf(ResultActions actions) {
        return actions.andReturn().getResponse().getStatus();
    }

    private Long count() {
        return jdbc.queryForObject("SELECT count(*) FROM schedules", Long.class);
    }

    private LocalDateTime canceledAt(String id) {
        return jdbc.queryForObject("SELECT canceled_at FROM schedules WHERE id = ?::uuid", LocalDateTime.class, id);
    }

    private List<ResultActions> simultaneously(List<Callable<ResultActions>> requests) throws Exception {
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

    private void expectOneWinner(List<Callable<ResultActions>> requests, String conflictMessage) throws Exception {
        List<ResultActions> answers = simultaneously(requests);

        assertThat(answers.stream().filter(answer -> statusOf(answer) == 201)).hasSize(1);
        for (ResultActions answer : answers) {
            if (statusOf(answer) != 201) {
                answer.andExpect(status().isConflict());
                if (conflictMessage != null) {
                    answer.andExpect(jsonPath("$.message").value(conflictMessage));
                }
            }
        }
        assertThat(count()).isEqualTo(1);
    }

}
