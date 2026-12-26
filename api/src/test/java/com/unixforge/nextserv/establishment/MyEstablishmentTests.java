package com.unixforge.nextserv.establishment;

import com.jayway.jsonpath.DocumentContext;
import com.jayway.jsonpath.JsonPath;
import com.unixforge.nextserv.IntegrationTest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.json.JsonCompareMode;
import org.springframework.test.web.servlet.ResultActions;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.empty;
import static org.hamcrest.Matchers.hasSize;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Relógio fixo: terça, 10/03/2026, meio-dia em Fortaleza. */
class MyEstablishmentTests extends IntegrationTest {

    private static final String PATH = "/v1/api/my/establishments";
    private static final String SEARCH = "/v1/api/establishments";
    private static final String WEDNESDAY = "2026-03-11";

    private static final String BODY = """
            {"displayName": " Barbearia do Zé ", "category": " Barbearia ",
             "phone": "(83) 99999-0000", "description": " Cortes.\\r\\nBarba. ",
             "address": {"city": " Natal ", "district": "Tirol", "street": "Av. Afonso Pena", "number": 10, "zipCode": "59020100"},
             "latitude": -5.79, "longitude": -35.21,
             "services": [{"id": null, "name": " Corte ", "price": 40.5, "duration_minutes": 30}],
             "opening_hours": [{"day_of_week": 3, "opens_at": "14:00", "closes_at": "24:00"},
                               {"day_of_week": 3, "opens_at": "08:00", "closes_at": "12:00"}]}
            """;

    @MockitoBean
    private Clock clock;

    @Value("${app.timezone}")
    private ZoneId zone;

    private UUID ana;
    private UUID bia;

    @BeforeEach
    void setUp() {
        when(clock.getZone()).thenReturn(zone);
        when(clock.instant()).thenReturn(Instant.parse("2026-03-10T15:00:00Z"));
        ana = insertAccount("ana@x.com");
        bia = insertAccount("bia@x.com");
    }

    @Test
    void createAnswersTheBodyWithIdAndSlug() throws Exception {
        String body = body(create(ana, BODY).andExpect(status().isCreated()));
        String id = JsonPath.read(body, "$.id");

        String expected = """
                {"id": "%s", "slug": "barbearia-do-ze", "displayName": "Barbearia do Zé", "category": "Barbearia",
                 "phone": "83999990000", "description": "Cortes.\\nBarba.",
                 "address": {"city": "Natal", "district": "Tirol", "street": "Av. Afonso Pena", "number": 10, "zipCode": "59020-100"},
                 "latitude": -5.79, "longitude": -35.21,
                 "services": [{"id": "%s", "name": "Corte", "price": 40.50, "duration_minutes": 30}],
                 "opening_hours": [{"day_of_week": 3, "opens_at": "08:00", "closes_at": "12:00"},
                                   {"day_of_week": 3, "opens_at": "14:00", "closes_at": "24:00"}]}
                """.formatted(id, serviceId(body));
        find(ana, id).andExpect(status().isOk()).andExpect(content().json(expected, JsonCompareMode.STRICT));
        // A resposta serve de corpo para o PUT sem mudar nada
        update(ana, id, body).andExpect(status().isOk()).andExpect(content().json(expected, JsonCompareMode.STRICT));
    }

    @Test
    void createdEstablishmentIsFoundAndTakesBookingsInItsOpeningHours() throws Exception {
        String body = body(create(ana, BODY));
        String id = JsonPath.read(body, "$.id");

        for (String[] filter : new String[][]{{"query", "ze"}, {"query", "corte"}, {"bbox", "-35.22,-5.8,-35.2,-5.78"}}) {
            mvc.perform(get(SEARCH).param(filter[0], filter[1])).andExpect(jsonPath("$[*].id", contains(id)))
                    .andExpect(jsonPath("$[0].rating").value((Object) null)).andExpect(jsonPath("$[0].rating_count").value(0));
        }

        book(bia, serviceId(body), "12:00").andExpect(status().isBadRequest());
        book(bia, serviceId(body), "8:00").andExpect(status().isCreated());
        book(bia, serviceId(body), "23:00").andExpect(status().isCreated());
    }

    @Test
    void listsOnlyOwnFromTheNewestToTheOldest() throws Exception {
        insertEstablishment("sem-dono");
        create(bia, BODY);
        create(ana, with("$.displayName", "Primeiro"));
        create(ana, with("$.displayName", "Segundo"));

        list(ana).andExpect(jsonPath("$[*].slug", contains("segundo", "primeiro")))
                .andExpect(jsonPath("$[1].opening_hours", hasSize(2))).andExpect(jsonPath("$[1].services", hasSize(1)));
        list(insertAccount("caio@x.com")).andExpect(jsonPath("$", empty()));
    }

    @Test
    void establishmentOfAnotherAccountLooksMissing() throws Exception {
        String id = JsonPath.read(body(create(ana, BODY)), "$.id");

        for (String other : new String[]{id, insertEstablishment("sem-dono").toString(), UUID.randomUUID().toString()}) {
            for (ResultActions answer : List.of(find(bia, other), update(bia, other, with("$.displayName", "Invadido")))) {
                answer.andExpect(status().isNotFound()).andExpect(jsonPath("$.message").value("Estabelecimento não encontrado"));
            }
        }
        find(ana, id).andExpect(jsonPath("$.displayName").value("Barbearia do Zé"));
    }

    @Test
    void needsATokenAndIgnoresOwnerInTheBody() throws Exception {
        mvc.perform(get(PATH)).andExpect(status().isUnauthorized());
        mvc.perform(get(PATH + "/" + UUID.randomUUID())).andExpect(status().isUnauthorized());
        mvc.perform(post(PATH).contentType(MediaType.APPLICATION_JSON).content(BODY)).andExpect(status().isUnauthorized());
        mvc.perform(put(PATH + "/" + UUID.randomUUID()).contentType(MediaType.APPLICATION_JSON).content(BODY))
                .andExpect(status().isUnauthorized());

        DocumentContext json = JsonPath.parse(BODY);
        for (String name : List.of("ownerId", "owner_id", "accountId")) {
            json.put("$", name, bia.toString());
        }
        json.put("$", "slug", "outro").put("$", "rating", 5).put("$", "rating_count", 9);
        create(ana, json.jsonString()).andExpect(status().isCreated()).andExpect(jsonPath("$.slug").value("barbearia-do-ze"));

        list(bia).andExpect(jsonPath("$", empty()));
        assertThat(jdbc.queryForObject("SELECT rating_count FROM establishments", Integer.class)).isZero();
    }

    @Test
    void updateReplacesEverythingButTheSlugAndTheRating() throws Exception {
        String created = body(create(ana, BODY));
        String id = JsonPath.read(created, "$.id");
        jdbc.update("UPDATE establishments SET rating = 4.5, rating_sum = 9, rating_count = 2");

        update(ana, id, """
                {"displayName": "Salão", "category": "Beleza",
                 "address": {"city": "Recife", "district": "Boa Vista", "street": "Rua B", "number": 0, "zipCode": "50000-000"},
                 "latitude": 90, "longitude": -180,
                 "services": [{"name": "Barba", "price": 0, "duration_minutes": 5},
                              {"id": "%s", "name": "Corte novo", "price": 99999999.99, "duration_minutes": 1440}],
                 "opening_hours": [{"day_of_week": 7, "opens_at": "00:00", "closes_at": "24:00"}]}
                """.formatted(serviceId(created))).andExpect(status().isOk())
                .andExpect(jsonPath("$.slug").value("barbearia-do-ze"))
                .andExpect(jsonPath("$.displayName").value("Salão")).andExpect(jsonPath("$.category").value("Beleza"))
                .andExpect(jsonPath("$.address.city").value("Recife")).andExpect(jsonPath("$.address.number").value(0))
                .andExpect(jsonPath("$.latitude").value(90.0)).andExpect(jsonPath("$.longitude").value(-180.0))
                .andExpect(jsonPath("$.services[*].name", contains("Barba", "Corte novo")))
                .andExpect(jsonPath("$.services[1].id").value(serviceId(created)))
                .andExpect(jsonPath("$.services[1].price").value(99999999.99))
                .andExpect(jsonPath("$.opening_hours", hasSize(1)))
                .andExpect(jsonPath("$.opening_hours[0].closes_at").value("24:00"));

        assertThat(jdbc.queryForObject("SELECT concat_ws(' ', rating, rating_sum, rating_count) FROM establishments", String.class))
                .isEqualTo("4.5 9 2");
    }

    @Test
    void removedServiceDisappearsButItsBookingStays() throws Exception {
        String created = body(create(ana, BODY));
        String id = JsonPath.read(created, "$.id");
        String corte = serviceId(created);
        book(bia, corte, "8:00").andExpect(status().isCreated());
        create(ana, with("$.displayName", "Vizinho", "$.services[0].name", "Unha", "$.services[0].price", 45));

        update(ana, id, with("$.services[0].name", "Barba", "$.services[0].price", 50,
                "$.opening_hours", List.of(Map.of("day_of_week", 5, "opens_at", "08:00", "closes_at", "09:00"))))
                .andExpect(status().isOk()).andExpect(jsonPath("$.services[*].name", contains("Barba")));

        mvc.perform(get(SEARCH).param("query", "corte")).andExpect(jsonPath("$", empty()));
        // O removido, de 40,50, seria o mais barato
        mvc.perform(get(SEARCH)).andExpect(jsonPath("$[?(@.id == '" + id + "')].services[*].name", contains("Barba")))
                .andExpect(jsonPath("$[?(@.displayName == 'Vizinho')].tags[*]", contains("best_price")));
        mvc.perform(get(SEARCH + "/" + id)).andExpect(jsonPath("$.services[*].name", contains("Barba")));
        find(ana, id).andExpect(jsonPath("$.services[*].name", contains("Barba")));
        list(ana).andExpect(jsonPath("$[1].services[*].name", contains("Barba")));
        mvc.perform(get(SEARCH + "/" + id + "/availability").param("serviceId", corte)).andExpect(status().isNotFound());
        book(ana, corte, "9:00").andExpect(status().isNotFound());

        mvc.perform(get("/v1/api/schedules").header("Authorization", bearer(bia))).andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].service.name").value("Corte")).andExpect(jsonPath("$[0].start_time").value("8:00"));

        // Removido não volta pelo id
        update(ana, id, with("$.services[0].id", corte)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields['services[0].id']").isString());
    }

    @Test
    void serviceIdMustBelongToTheEstablishmentAndComeOnce() throws Exception {
        String created = body(create(ana, BODY));
        String id = JsonPath.read(created, "$.id");
        String other = serviceId(body(create(ana, BODY)));

        for (String serviceId : new String[]{other, UUID.randomUUID().toString()}) {
            String json = with("$.displayName", "Mudou", "$.services[0].id", serviceId);
            for (ResultActions answer : List.of(update(ana, id, json), create(ana, json))) {
                answer.andExpect(status().isBadRequest()).andExpect(jsonPath("$.fields['services[0].id']").isString());
            }
        }
        Map<String, Object> repeated = Map.of("id", serviceId(created), "name", "X", "price", 1, "duration_minutes", 30);
        update(ana, id, with("$.services", List.of(repeated, repeated))).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields['services[1].id']").isString());

        // O 400 desfaz tudo
        find(ana, id).andExpect(jsonPath("$.displayName").value("Barbearia do Zé"))
                .andExpect(jsonPath("$.services[0].id").value(serviceId(created)));
        list(ana).andExpect(jsonPath("$", hasSize(2)));
    }

    @Test
    void tokenOfAMissingAccountIsRefused() throws Exception {
        create(UUID.randomUUID(), BODY).andExpect(status().isUnauthorized());
    }

    // \0 é o caractere nulo e \uD800, um surrogate solto; o texto vai no JSON como está aqui
    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "$.displayName | null | displayName", "$.displayName | '\"  \"' | displayName",
            "$.displayName | '\"a\\u0000b\"' | displayName", "$.category | '\"a\\u0000\"' | category",
            "$.displayName | '\"a\\uD800b\"' | displayName", "$.displayName | '\"\\u00A0\\u200B\"' | displayName",
            "$.address | null | address", "$.address.city | null | address.city", "$.address.city | '\"\\u0000\"' | address.city",
            "$.address.district | '\"\"' | address.district", "$.address.street | '\"a\\u0000\"' | address.street",
            "$.address.number | null | address.number", "$.address.number | -1 | address.number",
            "$.address.number | 1000000 | address.number", "$.address.number | 1.5 | address.number", "$.address.number | 1e2147483647 | address.number",
            "$.address.zipCode | '\"5902010\"' | address.zipCode", "$.address.zipCode | '\"5902-0100\"' | address.zipCode",
            "$.latitude | null | latitude", "$.latitude | 90.1 | latitude", "$.latitude | '\"NaN\"' | latitude",
            "$.longitude | null | longitude", "$.longitude | -180.1 | longitude",
            "$.services | null | services", "$.services | [] | services", "$.services | [null] | services[0]",
            "$.services[0].name | null | services[0].name", "$.services[0].name | '\"a\\u0000\"' | services[0].name",
            "$.services[0].price | null | services[0].price", "$.services[0].price | -0.01 | services[0].price",
            "$.services[0].price | 0.001 | services[0].price", "$.services[0].price | 100000000 | services[0].price",
            "$.services[0].price | 1e2147483647 | services[0].price",
            "$.services[0].duration_minutes | null | services[0].duration_minutes",
            "$.services[0].duration_minutes | 4 | services[0].duration_minutes",
            "$.services[0].duration_minutes | 1441 | services[0].duration_minutes",
            "$.services[0].duration_minutes | 30.5 | services[0].duration_minutes",
            "$.opening_hours | null | opening_hours", "$.opening_hours | [] | opening_hours",
            "$.opening_hours | [null] | opening_hours[0]",
            "$.opening_hours[1].day_of_week | null | opening_hours[1].day_of_week",
            "$.opening_hours[1].day_of_week | 0 | opening_hours[1].day_of_week",
            "$.opening_hours[1].day_of_week | 8 | opening_hours[1].day_of_week",
            "$.opening_hours[1].opens_at | '\"24:00\"' | opening_hours[1].opens_at",
            "$.opening_hours[1].opens_at | '\"8:00\"' | opening_hours[1].opens_at",
            "$.opening_hours[1].closes_at | null | opening_hours[1].closes_at",
            "$.opening_hours[1].closes_at | '\"24:01\"' | opening_hours[1].closes_at",
            "$.opening_hours[1].closes_at | '\"08:00\"' | opening_hours[1].closes_at",
            "$.opening_hours[1].closes_at | '\"07:00\"' | opening_hours[1].closes_at",
            "$.opening_hours[1].closes_at | '\"14:01\"' | opening_hours"})
    void invalidFieldsAreNamedAsTheClientSentThem(String path, String value, String field) throws Exception {
        String json = JsonPath.parse(BODY).set(path, "@@").jsonString().replace("\"@@\"", value);

        create(ana, json).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Dados inválidos"))
                .andExpect(jsonPath("$.fields.length()").value(1))
                .andExpect(jsonPath("$.fields['" + field + "']").isString());
        list(ana).andExpect(jsonPath("$", empty()));
    }

    @Test
    void acceptsTheLimitsAndRefusesOneMore() throws Exception {
        for (Object[] limit : new Object[][]{{"$.displayName", 120}, {"$.category", 60}, {"$.address.city", 100},
                {"$.address.district", 100}, {"$.address.street", 150}, {"$.services[0].name", 120}}) {
            create(ana, with(limit[0], "á".repeat((int) limit[1]))).andExpect(status().isCreated());
            create(ana, with(limit[0], "á".repeat((int) limit[1] + 1))).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.fields['" + limit[0].toString().substring(2) + "']").isString());
        }
        create(ana, with("$.address.number", 999999)).andExpect(status().isCreated());

        Map<String, Object> service = Map.of("name", "X", "price", 1, "duration_minutes", 30);
        create(ana, with("$.services", Collections.nCopies(50, service))).andExpect(status().isCreated());
        create(ana, with("$.services", Collections.nCopies(51, service))).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.services").isString());

        // Encostados: 4 por dia
        List<Map<String, Object>> periods = new ArrayList<>();
        for (int day = 1; day <= 7; day++) {
            for (String[] hours : new String[][]{{"18:00", "24:00"}, {"00:00", "06:00"}, {"06:00", "12:00"}, {"12:00", "18:00"}}) {
                periods.add(Map.of("day_of_week", day, "opens_at", hours[0], "closes_at", hours[1]));
            }
        }
        create(ana, with("$.opening_hours", periods)).andExpect(status().isCreated())
                .andExpect(jsonPath("$.opening_hours[0].opens_at").value("00:00"));
        periods.add(periods.getFirst());
        create(ana, with("$.opening_hours", periods)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.opening_hours").value("Cadastre de 1 a 28 períodos de atendimento."));
    }

    @ParameterizedTest
    @CsvSource({"Salão & Cia., salao-cia", "★★★, local", "--Ação--, acao"})
    void slugComesFromTheName(String name, String slug) throws Exception {
        create(ana, with("$.displayName", name)).andExpect(jsonPath("$.slug").value(slug));
    }

    @Test
    void simultaneousCreationsGetDifferentSlugs() throws Exception {
        String json = with("$.displayName", "a".repeat(120));
        List<Callable<ResultActions>> requests = new ArrayList<>();
        for (int i = 0; i < 8; i++) {
            UUID account = insertAccount("conta" + i + "@x.com");
            requests.add(() -> create(account, json));
        }

        for (ResultActions answer : simultaneously(requests)) {
            answer.andExpect(status().isCreated());
        }
        assertThat(jdbc.queryForObject("SELECT count(DISTINCT slug) FROM establishments", Integer.class)).isEqualTo(8);
    }

    @Test
    void eachAccountHasAtMostTwentyEvenWhenSimultaneous() throws Exception {
        for (int i = 0; i < 18; i++) {
            create(ana, BODY).andExpect(status().isCreated());
        }

        List<ResultActions> answers = simultaneously(Collections.nCopies(6, () -> create(ana, BODY)));

        assertThat(answers).extracting(answer -> answer.andReturn().getResponse().getStatus())
                .containsExactlyInAnyOrder(201, 201, 409, 409, 409, 409);
        create(ana, BODY).andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Você já cadastrou o máximo de 20 locais"));
        create(bia, BODY).andExpect(status().isCreated());
    }

    @Test
    void simultaneousUpdatesLeaveOneOfThemWhole() throws Exception {
        String id = JsonPath.read(body(create(ana, BODY)), "$.id");
        List<Callable<ResultActions>> requests = new ArrayList<>();
        for (int i = 0; i < 8; i++) {
            String json = with("$.displayName", "Nome " + i, "$.services[0].name", "Nome " + i, "$.address.street", "Nome " + i,
                    "$.opening_hours[0].opens_at", "14:0" + i);
            requests.add(() -> update(ana, id, json));
        }

        for (ResultActions answer : simultaneously(requests)) {
            answer.andExpect(status().isOk());
        }

        String result = body(find(ana, id));
        String name = JsonPath.read(result, "$.displayName");
        assertThat(JsonPath.<List<String>>read(result, "$.services[*].name")).containsExactly(name);
        assertThat(JsonPath.<String>read(result, "$.address.street")).isEqualTo(name);
        assertThat(JsonPath.<List<String>>read(result, "$.opening_hours[*].opens_at"))
                .containsExactly("08:00", "14:0" + name.charAt(5));
    }

    // O agendamento ou sai antes da edição ou não acha mais o serviço
    @Test
    void updateSimultaneousToABookingNeverFails() throws Exception {
        for (int i = 0; i < 10; i++) {
            String created = body(create(ana, BODY));
            String id = JsonPath.read(created, "$.id");
            UUID account = insertAccount("conta" + i + "@x.com");

            List<ResultActions> answers = simultaneously(List.of(
                    () -> update(ana, id, with("$.services[0].name", "Barba")),
                    () -> book(account, serviceId(created), "8:00")));

            answers.getFirst().andExpect(status().isOk()).andExpect(jsonPath("$.services[*].name", contains("Barba")));
            assertThat(answers.getLast().andReturn().getResponse().getStatus()).isIn(201, 404);
        }
    }

    @Test
    void bookingWaitsForTheUpdateInProgress() throws Exception {
        String created = body(create(ana, BODY));
        UUID id = UUID.fromString(JsonPath.read(created, "$.id"));

        try (var connection = jdbc.getDataSource().getConnection(); var statement = connection.createStatement()) {
            connection.setAutoCommit(false);
            statement.execute("SELECT 1 FROM establishments WHERE id = '" + id + "' FOR UPDATE");
            statement.execute("UPDATE services SET removed_at = now()");

            Thread commit = Thread.startVirtualThread(() -> {
                try {
                    while (jdbc.queryForObject("SELECT count(*) FROM pg_stat_activity WHERE wait_event_type = 'Lock'", Integer.class) == 0) {
                        Thread.sleep(20);
                    }
                    connection.commit();
                } catch (Exception ex) {
                    throw new IllegalStateException(ex);
                }
            });
            book(bia, serviceId(created), "8:00").andExpect(status().isNotFound());
            commit.join();
        }
    }

    private ResultActions list(UUID account) throws Exception {
        return mvc.perform(get(PATH).header("Authorization", bearer(account))).andExpect(status().isOk());
    }

    private ResultActions find(UUID account, String id) throws Exception {
        return mvc.perform(get(PATH + "/" + id).header("Authorization", bearer(account)));
    }

    private ResultActions create(UUID account, String json) throws Exception {
        return mvc.perform(post(PATH).header("Authorization", bearer(account)).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private ResultActions update(UUID account, String id, String json) throws Exception {
        return mvc.perform(put(PATH + "/" + id).header("Authorization", bearer(account))
                .contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private ResultActions book(UUID account, String service, String time) throws Exception {
        return mvc.perform(post("/v1/api/schedules").header("Authorization", bearer(account)).contentType(MediaType.APPLICATION_JSON)
                .content("{\"serviceId\": \"%s\", \"day\": \"%s\", \"start_time\": \"%s\"}".formatted(service, WEDNESDAY, time)));
    }

    /** O {@code BODY} com outros valores: caminho, valor, caminho, valor... */
    private static String with(Object... changes) {
        DocumentContext json = JsonPath.parse(BODY);
        for (int i = 0; i < changes.length; i += 2) {
            json.set((String) changes[i], changes[i + 1]);
        }
        return json.jsonString();
    }

    private static String body(ResultActions actions) throws Exception {
        return actions.andReturn().getResponse().getContentAsString();
    }

    private static String serviceId(String body) {
        return JsonPath.read(body, "$.services[0].id");
    }

}
