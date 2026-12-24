package com.unixforge.nextserv.favorite;

import com.unixforge.nextserv.IntegrationTest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.servlet.ResultActions;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.http.HttpMethod.DELETE;
import static org.springframework.http.HttpMethod.GET;
import static org.springframework.http.HttpMethod.PUT;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class FavoriteTests extends IntegrationTest {

    private static final String PATH = "/v1/api/favorites";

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

    // E11
    @Test
    void putAndDeleteAreIdempotent() throws Exception {
        for (int i = 0; i < 2; i++) {
            perform(PUT, "/" + barbearia, ana).andExpect(status().isNoContent()).andExpect(content().string(""));
        }
        expectFavorites(ana, barbearia);

        for (int i = 0; i < 2; i++) {
            perform(DELETE, "/" + barbearia, ana).andExpect(status().isNoContent());
        }
        expectFavorites(ana);

        perform(DELETE, "/" + UUID.randomUUID(), ana).andExpect(status().isNoContent());
    }

    @Test
    void concurrentPutsAndDeletesAlwaysAnswer204() throws Exception {
        for (HttpMethod method : List.of(PUT, DELETE)) {
            CountDownLatch start = new CountDownLatch(1);
            List<Future<Integer>> statuses = new ArrayList<>();

            try (ExecutorService executor = Executors.newFixedThreadPool(8)) {
                for (int i = 0; i < 8; i++) {
                    statuses.add(executor.submit(() -> {
                        start.await();
                        return perform(method, "/" + barbearia, ana).andReturn().getResponse().getStatus();
                    }));
                }
                start.countDown();
            }

            for (Future<Integer> status : statuses) {
                assertThat(status.get()).isEqualTo(204);
            }
            assertThat(jdbc.queryForObject("SELECT count(*) FROM favorites", Long.class)).isEqualTo(method == PUT ? 1 : 0);
        }
    }

    @Test
    void unknownEstablishmentAnswers404AndInvalidId400() throws Exception {
        perform(PUT, "/" + UUID.randomUUID(), ana).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Estabelecimento não encontrado"));
        perform(PUT, "/1", ana).andExpect(status().isBadRequest());
    }

    @Test
    void tokenOfAMissingAccountAnswers401() throws Exception {
        perform(PUT, "/" + barbearia, UUID.randomUUID()).andExpect(status().isUnauthorized());
    }

    // E12
    @Test
    void eachAccountSeesAndChangesOnlyItsOwn() throws Exception {
        perform(PUT, "/" + barbearia, ana);
        perform(PUT, "/" + clinica, ana);
        perform(PUT, "/" + clinica, bia);
        perform(DELETE, "/" + clinica, bia);
        perform(PUT, "/" + barbearia, bia);

        expectFavorites(ana, barbearia, clinica);
        expectFavorites(bia, barbearia);
    }

    @Test
    void everyRouteNeedsAToken() throws Exception {
        mvc.perform(request(GET, PATH)).andExpect(status().isUnauthorized());
        mvc.perform(request(PUT, PATH + "/" + barbearia)).andExpect(status().isUnauthorized());
        mvc.perform(request(DELETE, PATH + "/" + barbearia)).andExpect(status().isUnauthorized());
    }

    private ResultActions perform(HttpMethod method, String path, UUID account) throws Exception {
        return mvc.perform(request(method, PATH + path).header("Authorization", bearer(account)));
    }

    private void expectFavorites(UUID account, UUID... ids) throws Exception {
        // Corpo exato: string[] puro, ordenado pelo id como texto (a mesma ordem do uuid no PostgreSQL)
        String expected = Stream.of(ids).map(id -> "\"" + id + "\"").sorted().toList().toString().replace(" ", "");

        perform(GET, "", account).andExpect(status().isOk()).andExpect(content().string(expected));
    }

}
