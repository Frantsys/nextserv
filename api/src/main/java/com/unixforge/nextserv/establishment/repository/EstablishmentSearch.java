package com.unixforge.nextserv.establishment.repository;

import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * Busca com distância e tags. As tags comparam TODO o resultado filtrado, não só a página, e só existem com 2 ou
 * mais estabelecimentos. Cada uma vai para um único estabelecimento; no empate, o de menor id:
 * closer (menor distância, só com localização), best_price (serviço mais barato) e best_rating (maior nota, só entre os avaliados).
 */
@Repository
@RequiredArgsConstructor
public class EstablishmentSearch {

    // O texto é escapado depois do search_text porque o unaccent converte outros caracteres em % e _.
    // O LEFT JOIN mantém o total mesmo quando a página pedida passa do fim.
    private static final String SQL = """
            WITH search AS (
                SELECT '%' || regexp_replace(search_text(:query), '([\\\\%_])', '\\\\\\1', 'g') || '%' AS pattern
            ), matches AS (
                SELECT e.id, e.display_name, CASE WHEN e.rating_count > 0 THEN e.rating END AS rating,
                       earth_distance(ll_to_earth(e.latitude, e.longitude),
                                      ll_to_earth(cast(:lat AS float8), cast(:lng AS float8))) AS distance,
                       (SELECT min(s.price) FROM services s WHERE s.establishment_id = e.id AND s.removed_at IS NULL) AS min_price
                FROM establishments e
                WHERE e.latitude BETWEEN :minLat AND :maxLat AND e.longitude BETWEEN :minLng AND :maxLng
                  AND (cast(:favoriteIds AS uuid[]) IS NULL OR e.id = ANY (cast(:favoriteIds AS uuid[])))
                  AND (:query = '' OR e.id IN (
                        SELECT id FROM establishments
                        WHERE search_text(display_name) LIKE (SELECT pattern FROM search)
                           OR search_text(category) LIKE (SELECT pattern FROM search)
                        UNION ALL
                        SELECT establishment_id FROM services
                        WHERE removed_at IS NULL AND search_text(name) LIKE (SELECT pattern FROM search)))
            ), page AS (
                SELECT id, distance,
                       row_number() OVER (ORDER BY distance, CASE WHEN distance IS NULL THEN display_name END, id) AS position
                FROM matches
                ORDER BY position
                LIMIT :size OFFSET :offset
            )
            SELECT t.total, p.id, p.distance,
                   p.id = (SELECT id FROM matches WHERE distance IS NOT NULL ORDER BY distance, id LIMIT 1) AS closer,
                   p.id = (SELECT id FROM matches WHERE min_price IS NOT NULL ORDER BY min_price, id LIMIT 1) AS best_price,
                   p.id = (SELECT id FROM matches WHERE rating IS NOT NULL ORDER BY rating DESC, id LIMIT 1) AS best_rating
            FROM (SELECT count(*) AS total FROM matches) t LEFT JOIN page p ON true
            ORDER BY p.position
            """;

    private final JdbcClient jdbc;

    public record Hit(UUID id, Integer proximityMeters, List<String> tags) {}

    public record Result(long total, List<Hit> hits) {}

    /**
     * {@code query} vazia não filtra; {@code favoriteIds} nulo também não, mas vazio não acha nada.
     * {@code bbox} é minLng, minLat, maxLng, maxLat.
     */
    public Result search(String query, Double lat, Double lng, double[] bbox, List<UUID> favoriteIds, int page, int size) {
        return jdbc.sql(SQL)
                .param("query", query)
                .param("lat", lat)
                .param("lng", lng)
                .param("minLng", bbox[0])
                .param("minLat", bbox[1])
                .param("maxLng", bbox[2])
                .param("maxLat", bbox[3])
                .param("favoriteIds", favoriteIds == null ? null : favoriteIds.stream().map(UUID::toString).toArray(String[]::new))
                .param("size", size)
                .param("offset", (long) page * size)
                .query(rs -> {
                    long total = 0;
                    List<Hit> hits = new ArrayList<>();

                    while (rs.next()) {
                        total = rs.getLong("total");
                        UUID id = rs.getObject("id", UUID.class);
                        if (id == null) {
                            break;
                        }

                        List<String> tags = new ArrayList<>();
                        if (total > 1) {
                            for (String tag : List.of("closer", "best_price", "best_rating")) {
                                if (rs.getBoolean(tag)) {
                                    tags.add(tag);
                                }
                            }
                        }

                        Double distance = rs.getObject("distance", Double.class);
                        hits.add(new Hit(id, distance == null ? null : (int) Math.round(distance), tags));
                    }

                    return new Result(total, hits);
                });
    }

}
