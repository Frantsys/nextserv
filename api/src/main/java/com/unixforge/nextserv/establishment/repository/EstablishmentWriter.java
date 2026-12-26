package com.unixforge.nextserv.establishment.repository;

import com.unixforge.nextserv.establishment.model.Address;
import com.unixforge.nextserv.establishment.model.WeeklyPeriod;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;

/**
 * Gravação dos locais. É SQL, e não JPA, para cada comando escrever só as suas colunas (a nota muda por fora, em
 * {@link EstablishmentRepository#addRating}). Todos os métodos rodam na transação de quem chama.
 */
@Repository
@RequiredArgsConstructor
public class EstablishmentWriter {

    // 1 e 2 são as travas dos agendamentos
    private static final int OWNER_LOCK = 3;

    private final JdbcClient jdbc;

    /** Põe em fila os cadastros simultâneos da mesma conta, até o fim da transação. */
    public void lockOwner(UUID ownerId) {
        jdbc.sql("SELECT cast(pg_advisory_xact_lock(:scope, hashtext(cast(:id AS text))) AS text)")
                .param("scope", OWNER_LOCK).param("id", ownerId)
                .query(String.class).single();
    }

    public int countByOwner(UUID ownerId) {
        return jdbc.sql("SELECT count(*) FROM establishments WHERE owner_id = :ownerId")
                .param("ownerId", ownerId)
                .query(Integer.class).single();
    }

    /** Trava o local até o fim da transação. Falso se não existe ou é de outra conta. */
    public boolean lock(UUID id, UUID ownerId) {
        return jdbc.sql("SELECT id FROM establishments WHERE id = :id AND owner_id = :ownerId FOR UPDATE")
                .param("id", id).param("ownerId", ownerId)
                .query(UUID.class).optional().isPresent();
    }

    /**
     * O nome e a categoria ficam, para o histórico dos clientes; o endereço e o contato, que podem ser da pessoa, não.
     * Sem serviços, nada mais pode ser agendado.
     */
    public List<UUID> removeAllOf(UUID ownerId) {
        // FOR UPDATE, como em lock(): só ele espera os agendamentos em andamento
        jdbc.sql("SELECT id FROM establishments WHERE owner_id = :ownerId ORDER BY id FOR UPDATE")
                .param("ownerId", ownerId)
                .query(UUID.class).list();
        List<UUID> ids = jdbc.sql("""
                UPDATE establishments
                SET removed_at = now(), owner_id = NULL, phone = NULL, description = NULL,
                    city = '', district = '', street = '', number = 0, zip_code = '', latitude = 0, longitude = 0
                WHERE owner_id = :ownerId
                RETURNING id
                """)
                .param("ownerId", ownerId)
                .query(UUID.class).list();
        ids.forEach(id -> findServiceIds(id).forEach(this::removeService));
        return ids;
    }

    /** Falso se o slug já existe. */
    public boolean insert(UUID id, UUID ownerId, String slug, String displayName, String category, String phone, String description,
                          Address address,
                          double latitude, double longitude) {
        return bind("""
                INSERT INTO establishments (id, owner_id, slug, display_name, category, phone, description, city,
                                            district, street, number, zip_code, latitude, longitude)
                VALUES (:id, :ownerId, :slug, :displayName, :category, :phone, :description, :city,
                        :district, :street, :number, :zipCode, :latitude, :longitude)
                ON CONFLICT (slug) DO NOTHING
                """, id, displayName, category, phone, description, address, latitude, longitude)
                .param("ownerId", ownerId).param("slug", slug)
                .update() == 1;
    }

    public void update(UUID id, String displayName, String category, String phone, String description,
                          Address address, double latitude, double longitude) {
        bind("""
                UPDATE establishments
                SET display_name = :displayName, category = :category, phone = :phone,
                    description = :description, city = :city, district = :district,
                    street = :street, number = :number, zip_code = :zipCode, latitude = :latitude, longitude = :longitude
                WHERE id = :id
                """, id, displayName, category, phone, description, address, latitude, longitude)
                .update();
    }

    private JdbcClient.StatementSpec bind(String sql, UUID id, String displayName, String category, String phone, String description,
                          Address address,
                                          double latitude, double longitude) {
        return jdbc.sql(sql)
                .param("id", id)
                .param("displayName", displayName)
                .param("category", category)
                .param("phone", phone)
                .param("description", description)
                .param("city", address.city())
                .param("district", address.district())
                .param("street", address.street())
                .param("number", address.number())
                .param("zipCode", address.zipCode())
                .param("latitude", latitude)
                .param("longitude", longitude);
    }

    public List<UUID> findServiceIds(UUID establishmentId) {
        return jdbc.sql("SELECT id FROM services WHERE establishment_id = :id AND removed_at IS NULL")
                .param("id", establishmentId)
                .query(UUID.class).list();
    }

    public void removeService(UUID id) {
        jdbc.sql("UPDATE services SET removed_at = now() WHERE id = :id").param("id", id).update();
    }

    /** Cria o serviço ou altera o que já tem esse id, que precisa ser do mesmo local. */
    public void saveService(UUID establishmentId, UUID id, String name, BigDecimal price, int durationMinutes) {
        jdbc.sql("""
                INSERT INTO services (id, establishment_id, name, price, duration_minutes)
                VALUES (:id, :establishmentId, :name, :price, :durationMinutes)
                ON CONFLICT (id) DO UPDATE
                SET name = excluded.name, price = excluded.price, duration_minutes = excluded.duration_minutes
                """)
                .param("id", id)
                .param("establishmentId", establishmentId)
                .param("name", name)
                .param("price", price)
                .param("durationMinutes", durationMinutes)
                .update();
    }

    public void replaceOpeningHours(UUID establishmentId, List<WeeklyPeriod> periods) {
        jdbc.sql("DELETE FROM opening_hours WHERE establishment_id = :id").param("id", establishmentId).update();

        for (WeeklyPeriod period : periods) {
            jdbc.sql("""
                    INSERT INTO opening_hours (establishment_id, day_of_week, opens_at, closes_at)
                    VALUES (:id, :day, cast(:opensAt AS time), cast(:closesAt AS time))
                    """)
                    .param("id", establishmentId)
                    .param("day", period.dayOfWeek())
                    .param("opensAt", period.opensAt())
                    .param("closesAt", period.closesAt())
                    .update();
        }
    }

    /** Os períodos de cada local, em ordem. Local sem nenhum não vem. */
    public Map<UUID, List<WeeklyPeriod>> findOpeningHours(Collection<UUID> establishmentIds) {
        record Row(UUID establishmentId, WeeklyPeriod period) {}

        return jdbc.sql("""
                SELECT establishment_id, day_of_week, left(cast(opens_at AS text), 5) AS opens_at,
                       left(cast(closes_at AS text), 5) AS closes_at
                FROM opening_hours
                WHERE establishment_id = ANY (cast(:ids AS uuid[]))
                ORDER BY day_of_week, opening_hours.opens_at
                """)
                .param("ids", establishmentIds.stream().map(UUID::toString).toArray(String[]::new))
                .query((rs, n) -> new Row(rs.getObject("establishment_id", UUID.class),
                        new WeeklyPeriod(rs.getInt("day_of_week"), rs.getString("opens_at"), rs.getString("closes_at"))))
                .list().stream()
                .collect(groupingBy(Row::establishmentId, mapping(Row::period, toList())));
    }

}
