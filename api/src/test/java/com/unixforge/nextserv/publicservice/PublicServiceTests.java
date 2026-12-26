package com.unixforge.nextserv.publicservice;

import com.unixforge.nextserv.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.test.json.JsonCompareMode;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Os dados vêm da própria migração, que também vale em produção. */
class PublicServiceTests extends IntegrationTest {

    private static final String PLACES = "/v1/api/public-places";

    @Test
    void listsEveryPlaceWithoutLogin() throws Exception {
        mvc.perform(get(PLACES)).andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(95)))
                .andExpect(jsonPath("$[*].name", hasItem("UBS Horácio Nóbrega")));
        mvc.perform(post(PLACES)).andExpect(status().isUnauthorized());
    }

    @Test
    void answersTheExactJsonOfAPlace() throws Exception {
        UUID id = id("Procon de Patos");
        mvc.perform(get(PLACES + "/" + id)).andExpect(status().isOk()).andExpect(content().json("""
                {
                  "id": "%s", "type": "citizen", "name": "Procon de Patos", "address": "Centro",
                  "phone": "8334233629", "whatsapp": "83993849902", "hours": "Segunda a sexta, 8h às 14h",
                  "latitude": -7.02917, "longitude": -37.2767,
                  "services": ["Reclamações e orientação ao consumidor"],
                  "note": "Há também núcleos no Jatobá e no Morro.",
                  "source": "Portal de Serviços da prefeitura e OpenStreetMap", "checked_on": "2026-12-26"
                }""".formatted(id), JsonCompareMode.STRICT));

        // O que a fonte não informa vai nulo, e não inventado
        mvc.perform(get(PLACES + "/" + id("CAPS II"))).andExpect(jsonPath("$.latitude").isEmpty())
                .andExpect(jsonPath("$.whatsapp").isEmpty()).andExpect(jsonPath("$.services", hasSize(0)));
        mvc.perform(get(PLACES + "/" + UUID.randomUUID())).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Órgão não encontrado"));
        mvc.perform(get(PLACES + "/x")).andExpect(status().isBadRequest());
    }

    @Test
    void listsTheGuides() throws Exception {
        mvc.perform(get("/v1/api/public-guides")).andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(11)))
                .andExpect(jsonPath("$[?(@.id == 'reclamar-no-procon')].documents.length()").value(4))
                .andExpect(jsonPath("$[?(@.id == 'reclamar-no-procon')].cost").value("Gratuito"));
    }

    @Test
    void everyPlaceIsUsable() {
        assertThat(jdbc.queryForObject("""
                SELECT count(*) FROM public_places WHERE coalesce(address, phone, whatsapp, latitude::text) IS NULL
                   OR latitude NOT BETWEEN -7.1 AND -6.94 OR longitude NOT BETWEEN -37.4 AND -37.25""", Integer.class)).isZero();
        assertThatThrownBy(() -> jdbc.update("UPDATE public_places SET latitude = NULL WHERE name = 'Procon de Patos'"))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    private UUID id(String name) {
        return jdbc.queryForObject("SELECT id FROM public_places WHERE name = ?", UUID.class, name);
    }

}
