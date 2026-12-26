package com.unixforge.nextserv.establishment;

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
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.MediaType;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.test.json.JsonCompareMode;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.ResultActions;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.empty;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class EstablishmentTests extends IntegrationTest {

    private static final String PATH = "/v1/api/establishments";
    private static final String NEAR_BARBEARIA = "-5.7890";
    private static final String NEAR_BARBEARIA_LNG = "-35.2080";
    private static final UUID BARBEARIA = UUID.fromString("00000000-0000-4000-8000-000000000001");
    private static final UUID CLINICA = UUID.fromString("00000000-0000-4000-8000-000000000002");
    private static final UUID MANICURE = UUID.fromString("00000000-0000-4000-8000-000000000103");

    private static final String CLINICA_JSON = """
            {
              "id": "00000000-0000-4000-8000-000000000002",
              "slug": "clinica",
              "displayName": "Clínica",
              "address": {"city": "Natal", "district": "Centro", "street": "Av. principal", "number": 400, "zipCode": "59000-000"},
              "category": "Saúde",
              "latitude": -5.789,
              "longitude": -35.207097,
              "rating": 4.7,
              "rating_count": 10,
              "tags": [],
              "proximity_meters": %s,
              "services": [{
                "id": "00000000-0000-4000-8000-000000000102",
                "name": "Manutenção de aparelho",
                "price": 120.00,
                "duration_minutes": "60"
              }]
            }
            """;

    @Autowired
    private EstablishmentCatalog catalog;

    @Autowired
    private Clock clock;

    @Autowired
    private EntityManagerFactory entityManagerFactory;

    @BeforeEach
    void loadSeed() {
        new ResourceDatabasePopulator(false, false, "UTF-8",
                new ClassPathResource("db/changelog/migrations/006-seed-dev.sql")).execute(jdbc.getDataSource());
        jdbc.update("UPDATE establishments SET rating_count = 10, rating_sum = rating * 10");
    }

    // E1
    @Test
    void searchAnswersTheExactJsonOfTheApp() throws Exception {
        search("query", "saude")
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(content().json("[" + CLINICA_JSON.formatted("null") + "]", JsonCompareMode.STRICT));
        search("query", "saude", "lat", NEAR_BARBEARIA, "lng", NEAR_BARBEARIA_LNG)
                .andExpect(content().json("[" + CLINICA_JSON.formatted("100") + "]", JsonCompareMode.STRICT));
    }

    // E2
    @ParameterizedTest
    @CsvSource({
            "clinica, clinica", "' CLÍNICA ', clinica", "SAUDE, clinica", "SALAO, salao", "manutencao, clinica",
            "BANHO E, pet-shop", "barbearia, barbearia"})
    void findsByNameCategoryOrServiceIgnoringCaseAndAccents(String query, String slug) throws Exception {
        expectSlugs(search("query", query), slug);
    }

    @Test
    void establishmentWithSeveralMatchingServicesComesOnce() throws Exception {
        insertService(BARBEARIA, "Corte infantil", "30");
        insertService(BARBEARIA, "Corte e barba", "60");

        expectSlugs(search("query", "corte"), "barbearia").andExpect(header().string("X-Total-Count", "1"))
                .andExpect(jsonPath("$[0].services[*].name", contains("Corte de cabelo", "Corte e barba", "Corte infantil")));
    }

    @Test
    void blankQueryListsAllByName() throws Exception {
        expectSlugs(search(), "barbearia", "clinica", "pet-shop", "salao");
        expectSlugs(search("query", "  "), "barbearia", "clinica", "pet-shop", "salao");
        expectSlugs(search("query", "nada disso")).andExpect(header().string("X-Total-Count", "0"));
    }

    // E3. O ％ (largura total) vira % no unaccent
    @ParameterizedTest
    @ValueSource(strings = {"%", "_", "\\", "％", "0%_\\"})
    void wildcardsAreLiteral(String query) throws Exception {
        expectSlugs(search("query", query));

        insertService(CLINICA, "Desconto 10%_\\", "10");

        expectSlugs(search("query", query), "clinica");
    }

    @Test
    void queryIsNeverConcatenated() throws Exception {
        expectSlugs(search("query", "' OR 1=1 --"));
        search("query", "a\0").andExpect(status().isBadRequest()).andExpect(jsonPath("$.fields.query").value("Texto inválido"));
    }

    // E4
    @Test
    void ordersByDistanceWhenLocated() throws Exception {
        expectSlugs(near(), "barbearia", "clinica", "salao", "pet-shop")
                .andExpect(jsonPath("$[*].proximity_meters", contains(14, 100, 350, 1200)));
        search().andExpect(jsonPath("$[*].proximity_meters", everyItem(nullValue())));
    }

    // E5
    @ParameterizedTest
    @CsvSource({
            "-5.7,", ", -35.2", "90.0001, 0", "-90.0001, 0", "0, 180.0001", "0, -180.0001", "NaN, 0", "0, NaN",
            "Infinity, 0", "0, -Infinity", "1e999, 0", "abc, 0"})
    void rejectsInvalidLocation(String lat, String lng) throws Exception {
        MockHttpServletRequestBuilder request = get(PATH);
        if (lat != null) request.param("lat", lat);
        if (lng != null) request.param("lng", lng);

        mvc.perform(request).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400)).andExpect(jsonPath("$.message").isString());
    }

    @ParameterizedTest
    @CsvSource({"90, 180", "-90, -180", "0, 0", "5.789, 144.792"})
    void acceptsTheLimitsOfTheGlobe(String lat, String lng) throws Exception {
        search("lat", lat, "lng", lng).andExpect(jsonPath("$", hasSize(4)));
    }

    // A posição da pessoa, fora da área, continua valendo para a distância e a ordem
    @Test
    void mapAreaFiltersTheWholeResult() throws Exception {
        String area = "-35.21,-5.793,-35.2075,-5.789";

        expectSlugs(near("bbox", area), "barbearia", "salao")
                .andExpect(jsonPath("$[*].proximity_meters", contains(14, 350)))
                .andExpect(jsonPath("$[1].tags", contains("best_price")));
        expectSlugs(near("bbox", area, "size", "1", "page", "1"), "salao").andExpect(header().string("X-Total-Count", "2"));
        expectSlugs(search("bbox", area, "query", "manicure"), "salao").andExpect(jsonPath("$[0].tags", empty()));

        UUID ana = insertAccount("ana@x.com");
        jdbc.update("INSERT INTO favorites (account_id, establishment_id) VALUES (?, ?), (?, ?)", ana, BARBEARIA, ana, CLINICA);
        expectSlugs(mvc.perform(get(PATH).param("bbox", area).param("favorites", "true").header("Authorization", bearer(ana))),
                "barbearia");
    }

    @Test
    void mapAreaIncludesItsEdges() throws Exception {
        expectSlugs(search("bbox", "-35.207097,-5.789,-35.207097,-5.789"), "clinica");
        expectSlugs(search("bbox", "0,0,180,90"));
        search("bbox", "-180,-90,180,90").andExpect(jsonPath("$", hasSize(4)));
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "1", "1,2,3", "1,2,3,4,5", "a,2,3,4", "1,,3,4", "1;2;3;4", "NaN,2,3,4", "1,2,3,NaN", "1,2,Infinity,4",
            "-180.1,0,0,0", "0,-90.1,0,0", "0,0,180.1,0", "0,0,0,90.1", "10,0,9.9,0", "0,10,0,9.9"})
    void rejectsInvalidMapArea(String bbox) throws Exception {
        search("bbox", bbox).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400)).andExpect(jsonPath("$.fields.bbox").isString());
    }

    // E6
    @Test
    void pagesDoNotRepeatNorSkipEvenWithTies() throws Exception {
        for (int i = 0; i < 4; i++) {
            UUID id = insertEstablishment("igual-" + i);
            jdbc.update("UPDATE establishments SET display_name = 'Igual' WHERE id = ?", id);
        }

        for (String[] location : new String[][]{{}, {"lat", NEAR_BARBEARIA, "lng", NEAR_BARBEARIA_LNG}}) {
            List<UUID> ids = new ArrayList<>();
            for (int page = 0; page < 3; page++) {
                String body = mvc.perform(params(get(PATH), location).param("size", "3").param("page", String.valueOf(page)))
                        .andExpect(status().isOk()).andExpect(header().string("X-Total-Count", "8"))
                        .andReturn().getResponse().getContentAsString();
                JsonPath.<List<String>>read(body, "$[*].id").forEach(id -> ids.add(UUID.fromString(id)));
            }
            assertThat(ids).hasSize(8).doesNotHaveDuplicates();
        }
    }

    @Test
    void limitsPageAndSize() throws Exception {
        for (int i = 0; i < 50; i++) {
            insertEstablishment("extra-" + i);
        }

        search().andExpect(jsonPath("$", hasSize(20)));
        search("size", "51").andExpect(jsonPath("$", hasSize(50))).andExpect(header().string("X-Total-Count", "54"));
        search("page", "2147483647", "size", "2147483647")
                .andExpect(jsonPath("$", empty())).andExpect(header().string("X-Total-Count", "54"));
    }

    @ParameterizedTest
    @CsvSource({"page, -1", "page, 2147483648", "page, x", "size, 0", "size, -1", "size, 99999999999"})
    void rejectsInvalidPagination(String name, String value) throws Exception {
        mvc.perform(get(PATH).param(name, value)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields." + name).isString());
    }

    // E7
    @Test
    void tagsCompareTheWholeResultAndNotThePage() throws Exception {
        near().andExpect(jsonPath("$[0].tags", contains("closer", "best_rating")))
                .andExpect(jsonPath("$[1].tags", empty()))
                .andExpect(jsonPath("$[2].tags", contains("best_price")))
                .andExpect(jsonPath("$[3].tags", empty()));

        near("size", "1").andExpect(jsonPath("$[0].tags", contains("closer", "best_rating")));
        near("size", "1", "page", "1").andExpect(jsonPath("$[0].tags", empty()));
        near("size", "1", "page", "2").andExpect(jsonPath("$[0].tags", contains("best_price")));
    }

    // E8
    @Test
    void tagsNeedLocationAndAtLeastTwoResults() throws Exception {
        search().andExpect(jsonPath("$[0].tags", contains("best_rating")))
                .andExpect(jsonPath("$[3].tags", contains("best_price")));
        near("query", "barbearia").andExpect(jsonPath("$", hasSize(1))).andExpect(jsonPath("$[0].tags", empty()));
    }

    @Test
    void tiesGoToTheSmallestIdAndWhoHasNoServiceDoesNotCompeteForPrice() throws Exception {
        // Mesmas coordenadas, nota e preço; a Barbearia tem o menor id. O último não tem serviço.
        jdbc.update("UPDATE establishments SET latitude = -5.789, longitude = -35.208, rating = 5, rating_sum = 50");
        jdbc.update("UPDATE services SET price = 10");
        jdbc.update("""
                INSERT INTO establishments SELECT '00000000-0000-4000-8000-000000000000', 'sem-servico', 'Sem serviço',
                       category, city, district, street, number, zip_code, 1, latitude, longitude, now()
                FROM establishments WHERE slug = 'barbearia'
                """);

        near().andExpect(jsonPath("$[0].slug").value("sem-servico"))
                .andExpect(jsonPath("$[0].tags", contains("closer")))
                .andExpect(jsonPath("$[0].services", empty()))
                .andExpect(jsonPath("$[1].slug").value("barbearia"))
                .andExpect(jsonPath("$[1].tags", contains("best_price", "best_rating")))
                .andExpect(jsonPath("$[2].tags", empty()));
    }

    @Test
    void whoHasNoRatingsAnswersNullAndDoesNotCompeteForRating() throws Exception {
        jdbc.update("UPDATE establishments SET rating_sum = 0, rating_count = 0 WHERE id = ?", BARBEARIA);

        search().andExpect(jsonPath("$[0].rating").value(nullValue()))
                .andExpect(jsonPath("$[0].rating_count").value(0))
                .andExpect(jsonPath("$[0].tags", empty()))
                .andExpect(jsonPath("$[1].tags", contains("best_rating")));

        jdbc.update("UPDATE establishments SET rating_sum = 0, rating_count = 0");
        search().andExpect(jsonPath("$[*].tags[*]", contains("best_price")));
    }

    // E9
    @Test
    void favoritesFilterNeedsLoginAndCombinesWithQuery() throws Exception {
        UUID ana = insertAccount("ana@x.com");
        UUID bia = insertAccount("bia@x.com");
        jdbc.update("INSERT INTO favorites (account_id, establishment_id) VALUES (?, ?), (?, ?)", ana, BARBEARIA, ana, CLINICA);

        mvc.perform(get(PATH).param("favorites", "true")).andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));

        expectSlugs(mvc.perform(get(PATH).param("favorites", "true").header("Authorization", bearer(ana))),
                "barbearia", "clinica")
                .andExpect(header().string("X-Total-Count", "2"))
                .andExpect(jsonPath("$[0].tags", contains("best_price", "best_rating")));
        expectSlugs(mvc.perform(get(PATH).param("favorites", "true").param("query", "saude").header("Authorization", bearer(ana))),
                "clinica");
        expectSlugs(mvc.perform(get(PATH).param("favorites", "true").header("Authorization", bearer(bia))));
        mvc.perform(get(PATH).header("Authorization", bearer(ana))).andExpect(jsonPath("$", hasSize(4)));
    }

    @Test
    void filtersCombineAndTagsCompareOnlyWhatIsLeft() throws Exception {
        expectSlugs(search("category", " SAUDE "), "clinica");
        expectSlugs(search("category", "Saú"));
        expectSlugs(search("category", ""), "barbearia", "clinica", "pet-shop", "salao");
        expectSlugs(search("maxPrice", "40"), "barbearia", "salao").andExpect(jsonPath("$[1].tags", contains("best_price")));
        expectSlugs(search("minRating", "4.7"), "barbearia", "clinica").andExpect(header().string("X-Total-Count", "2"));
        expectSlugs(search("minRating", "4.7", "maxPrice", "40", "category", "barbearia", "query", "corte"), "barbearia");

        // Serviço removido não conta, e quem não tem avaliações não tem nota
        jdbc.update("UPDATE services SET removed_at = now() WHERE establishment_id = ?", BARBEARIA);
        expectSlugs(search("maxPrice", "40"), "salao");
        jdbc.update("UPDATE establishments SET rating_sum = 0, rating_count = 0 WHERE id = ?", BARBEARIA);
        expectSlugs(search("minRating", "1"), "clinica", "pet-shop", "salao");
    }

    @Test
    void openNowFollowsTheOpeningHoursOfTheMoment() throws Exception {
        LocalDateTime now = LocalDateTime.now(clock);
        int today = now.getDayOfWeek().getValue();
        String time = now.format(DateTimeFormatter.ofPattern("HH:mm:ss"));

        expectSlugs(search("openNow", "true"));

        // 24:00 vale até a virada; a Clínica só abre amanhã
        insertOpeningHours(BARBEARIA, today, "00:00", "24:00");
        insertOpeningHours(CLINICA, today % 7 + 1, "00:00", "24:00");
        expectSlugs(search("openNow", "true"), "barbearia");
        expectSlugs(search("openNow", "false"), "barbearia", "clinica", "pet-shop", "salao");

        // Fechou neste instante
        if (now.toLocalTime().isAfter(LocalTime.of(0, 1))) {
            jdbc.update("UPDATE opening_hours SET closes_at = ?::time WHERE establishment_id = ?", time, BARBEARIA);
            expectSlugs(search("openNow", "true"));
        }
    }

    @Test
    void sortsByRatingWithTheUnratedLast() throws Exception {
        jdbc.update("UPDATE establishments SET rating_sum = 0, rating_count = 0 WHERE id = ?", BARBEARIA);

        expectSlugs(search("sort", "rating"), "clinica", "salao", "pet-shop", "barbearia");
        expectSlugs(near("sort", "rating"), "clinica", "salao", "pet-shop", "barbearia");
    }

    @ParameterizedTest
    @CsvSource({"maxPrice, -1", "maxPrice, x", "minRating, 0", "minRating, 5.1", "sort, name", "openNow, x"})
    void rejectsInvalidFilters(String name, String value) throws Exception {
        search(name, value).andExpect(status().isBadRequest()).andExpect(jsonPath("$.fields." + name).isString());
    }

    @Test
    void categoriesGroupSpellingsAndComeByNumberOfPlaces() throws Exception {
        for (String category : List.of("Saúde", "saude")) {
            jdbc.update("UPDATE establishments SET category = ? WHERE id = ?", category, insertEstablishment("extra-" + category.length() + category.charAt(0)));
        }

        mvc.perform(get(PATH + "/categories")).andExpect(status().isOk()).andExpect(content().json("""
                [{"name": "Saúde", "count": 3}, {"name": "Barbearia", "count": 1}, {"name": "Pet", "count": 1}, {"name": "Salão", "count": 1}]
                """, JsonCompareMode.STRICT));
    }

    // E10
    @Test
    void detailsAddContactAndOpeningHoursToTheSameFormat() throws Exception {
        jdbc.update("UPDATE establishments SET phone = '8334210000', description = 'Texto' WHERE id = ?", CLINICA);
        LocalDateTime now = LocalDateTime.now(clock);
        int today = now.getDayOfWeek().getValue();
        insertOpeningHours(CLINICA, today, "00:00", "24:00");
        String details = CLINICA_JSON.formatted("null").stripTrailing();

        mvc.perform(get(PATH + "/" + CLINICA)).andExpect(status().isOk())
                .andExpect(content().json(details.substring(0, details.length() - 1) + """
                        , "phone": "8334210000", "description": "Texto", "open_now": true,
                        "opening_hours": [{"day_of_week": %d, "opens_at": "00:00", "closes_at": "24:00"}]}
                        """.formatted(today), JsonCompareMode.STRICT));
        mvc.perform(get(PATH + "/" + BARBEARIA)).andExpect(jsonPath("$.phone").value(nullValue()))
                .andExpect(jsonPath("$.open_now").value(false)).andExpect(jsonPath("$.opening_hours", empty()));
        mvc.perform(get(PATH + "/" + UUID.randomUUID())).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Estabelecimento não encontrado"));
        mvc.perform(get(PATH + "/1")).andExpect(status().isBadRequest());
    }

    @Test
    void servicesOfThePageComeInASingleQuery() throws Exception {
        Statistics statistics = entityManagerFactory.unwrap(SessionFactory.class).getStatistics();
        statistics.setStatisticsEnabled(true);
        try {
            statistics.clear();
            search().andExpect(jsonPath("$", hasSize(4)));
            assertThat(statistics.getPrepareStatementCount()).isEqualTo(1);
        } finally {
            statistics.setStatisticsEnabled(false);
        }
    }

    @Test
    void catalogExposesServicesAndEstablishmentsToOtherModules() {
        BookableService service = catalog.findService(MANICURE).orElseThrow();

        assertThat(service.name()).isEqualTo("Manicure");
        assertThat(service.price()).isEqualByComparingTo("35");
        assertThat(service.durationMinutes()).isEqualTo(60);
        assertThat(service.establishment().displayName()).isEqualTo("Salão de Beleza");
        assertThat(catalog.findService(UUID.randomUUID())).isEmpty();

        assertThat(catalog.findEstablishments(List.of(BARBEARIA, CLINICA, UUID.randomUUID()))).containsExactlyInAnyOrder(
                new EstablishmentSummary(BARBEARIA, "barbearia", "Barbearia", "Barbearia"),
                new EstablishmentSummary(CLINICA, "clinica", "Clínica", "Saúde"));
        assertThat(catalog.findEstablishments(List.of())).isEmpty();
    }

    private ResultActions near(String... params) throws Exception {
        return mvc.perform(params(get(PATH), params).param("lat", NEAR_BARBEARIA).param("lng", NEAR_BARBEARIA_LNG))
                .andExpect(status().isOk());
    }

    private ResultActions search(String... params) throws Exception {
        return mvc.perform(params(get(PATH), params));
    }

    private static MockHttpServletRequestBuilder params(MockHttpServletRequestBuilder request, String... params) {
        for (int i = 0; i < params.length; i += 2) {
            request.param(params[i], params[i + 1]);
        }
        return request;
    }

    private static ResultActions expectSlugs(ResultActions actions, String... slugs) throws Exception {
        return actions.andExpect(status().isOk())
                .andExpect(jsonPath("$[*].slug", equalTo(List.of(slugs))));
    }

    private void insertService(UUID establishmentId, String name, String price) {
        jdbc.update("INSERT INTO services (id, establishment_id, name, price, duration_minutes) VALUES (gen_random_uuid(), ?, ?, ?, 30)",
                establishmentId, name, new BigDecimal(price));
    }

}
