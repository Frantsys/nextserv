--liquibase formatted sql

--changeset nextserv:008-ratings
--comment: rating é a média de rating_sum e rating_count, e os três mudam juntos. Com rating_count 0 o local não tem avaliações e rating não vale.
ALTER TABLE schedules
    ADD stars INTEGER CONSTRAINT ck_schedules_stars CHECK (stars BETWEEN 1 AND 5);

ALTER TABLE establishments
    ALTER rating DROP NOT NULL,
    ADD rating_sum INTEGER NOT NULL DEFAULT 0,
    ADD rating_count INTEGER NOT NULL DEFAULT 0,
    ADD CONSTRAINT ck_establishments_rating_sum CHECK (rating_sum BETWEEN rating_count AND 5 * rating_count),
    ADD CONSTRAINT ck_establishments_rating_average
        CHECK (rating_count = 0 OR rating = round(cast(rating_sum AS numeric) / rating_count, 1));

--changeset nextserv:008-seed-dev context:dev
--comment: Contagens múltiplas de 10, para a soma ser inteira e a média continuar a mesma.
UPDATE establishments e SET rating_count = seed.rating_count, rating_sum = e.rating * seed.rating_count
FROM (VALUES
    ('00000000-0000-4000-8000-000000000001', 40),
    ('00000000-0000-4000-8000-000000000002', 30),
    ('00000000-0000-4000-8000-000000000003', 50),
    ('00000000-0000-4000-8000-000000000004', 20)
) AS seed (id, rating_count)
-- Quem já tem avaliações de verdade fica como está
WHERE e.id = cast(seed.id AS uuid) AND e.rating_count = 0;

--changeset nextserv:008-coordinates-index
--comment: Para a busca pela área visível do mapa.
CREATE INDEX ix_establishments_coordinates ON establishments (latitude, longitude);
