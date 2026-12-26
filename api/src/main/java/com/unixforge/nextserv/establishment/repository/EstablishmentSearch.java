package com.unixforge.nextserv.establishment.repository;

import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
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
                SELECT e.id, e.display_name, CASE WHEN e.rating_count > 0 THEN e.rating END AS rating, e.rating_count,
                       earth_distance(ll_to_earth(e.latitude, e.longitude),
                                      ll_to_earth(cast(:lat AS float8), cast(:lng AS float8))) AS distance,
                       (SELECT min(s.price) FROM services s WHERE s.establishment_id = e.id AND s.removed_at IS NULL) AS min_price
                FROM establishments e
                WHERE e.removed_at IS NULL
                  AND e.latitude BETWEEN :minLat AND :maxLat AND e.longitude BETWEEN :minLng AND :maxLng
                  AND (cast(:favoriteIds AS uuid[]) IS NULL OR e.id = ANY (cast(:favoriteIds AS uuid[])))
                  AND (cast(:category AS text) IS NULL OR search_text(e.category) = search_text(:category))
                  AND (cast(:minRating AS numeric) IS NULL OR (e.rating_count > 0 AND e.rating >= cast(:minRating AS numeric)))
                  AND (cast(:maxPrice AS numeric) IS NULL OR EXISTS (
                        SELECT FROM services s
                        WHERE s.establishment_id = e.id AND s.removed_at IS NULL AND s.price <= cast(:maxPrice AS numeric)))
                  AND (cast(:openAt AS timestamp) IS NULL OR EXISTS (
                        SELECT FROM opening_hours h
                        WHERE h.establishment_id = e.id AND h.day_of_week = extract(isodow FROM cast(:openAt AS timestamp))
                          AND h.opens_at <= cast(cast(:openAt AS timestamp) AS time)
                          AND h.closes_at > cast(cast(:openAt AS timestamp) AS time)))
                  AND (:query = '' OR e.id IN (
                        SELECT id FROM establishments
                        WHERE search_text(display_name) LIKE (SELECT pattern FROM search)
                           OR search_text(category) LIKE (SELECT pattern FROM search)
                        UNION ALL
                        SELECT establishment_id FROM services
                        WHERE removed_at IS NULL AND search_text(name) LIKE (SELECT pattern FROM search)))
            ), page AS (
                SELECT id, distance,
                       row_number() OVER (ORDER BY CASE WHEN :byRating THEN rating END DESC NULLS LAST,
                                                   CASE WHEN :byRating THEN rating_count END DESC, distance, CASE WHEN distance IS NULL THEN display_name END, id) AS position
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

    // A mesma categoria pode ter sido escrita de formas diferentes: vale a mais comum
    private static final String CATEGORIES_SQL = """
            SELECT mode() WITHIN GROUP (ORDER BY category) AS name, count(*) AS count
            FROM establishments
            WHERE removed_at IS NULL
            GROUP BY search_text(category)
            ORDER BY count DESC, name
            """;

    private final JdbcClient jdbc;

    /** Nulo não filtra. {@code openAt} exige atendimento nesse momento, na hora local do app. */
    public record Filters(String category, LocalDateTime openAt, BigDecimal maxPrice, BigDecimal minRating) {}

    public record Hit(UUID id, Integer proximityMeters, List<String> tags) {}

    public record Result(long total, List<Hit> hits) {}

    /**
     * {@code query} vazia não filtra; {@code favoriteIds} nulo também não, mas vazio não acha nada.
     * {@code bbox} é minLng, minLat, maxLng, maxLat.
     */
    public Result search(String query, Double lat, Double lng, double[] bbox, List<UUID> favoriteIds,
                         Filters filters, boolean byRating, int page, int size) {
        return jdbc.sql(SQL)
                .param("query", query)
                .param("lat", lat)
                .param("lng", lng)
                .param("minLng", bbox[0])
                .param("minLat", bbox[1])
                .param("maxLng", bbox[2])
                .param("maxLat", bbox[3])
                .param("favoriteIds", favoriteIds == null ? null : favoriteIds.stream().map(UUID::toString).toArray(String[]::new))
                .param("category", filters.category())
                .param("openAt", filters.openAt())
                .param("maxPrice", filters.maxPrice())
                .param("minRating", filters.minRating())
                .param("byRating", byRating)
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

    public record Category(String name, long count) {}

    /** As categorias em uso, da que tem mais locais à que tem menos. */
    public List<Category> categories() {
        return jdbc.sql(CATEGORIES_SQL).query(Category.class).list();
    }

}
