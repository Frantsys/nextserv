--liquibase formatted sql

--changeset nextserv:007-create-opening-hours
--comment: Hora local (app.timezone). day_of_week vai de 1 (segunda) a 7 (domingo); dia sem período é fechado. closes_at aceita 24:00, a meia-noite do fim do dia.
CREATE TABLE opening_hours (
    establishment_id UUID    NOT NULL CONSTRAINT fk_opening_hours_establishment REFERENCES establishments (id),
    day_of_week      INTEGER NOT NULL CONSTRAINT ck_opening_hours_day CHECK (day_of_week BETWEEN 1 AND 7),
    opens_at         TIME    NOT NULL,
    closes_at        TIME    NOT NULL,
    CONSTRAINT pk_opening_hours PRIMARY KEY (establishment_id, day_of_week, opens_at),
    CONSTRAINT ck_opening_hours_period CHECK (closes_at > opens_at),
    -- A data só serve para montar o intervalo: o PostgreSQL não tem um de horas
    CONSTRAINT ex_opening_hours_overlap
        EXCLUDE USING gist (establishment_id WITH =, day_of_week WITH =,
                            tsrange(DATE '2000-01-01' + opens_at, DATE '2000-01-01' + closes_at, '[)') WITH &&)
);

--changeset nextserv:007-seed-dev context:dev
--comment: Horários dos 4 locais de exemplo. Vem antes do padrão abaixo, que só preenche quem ainda não tem nenhum; o DELETE cobre o banco que recebeu o padrão antes de ligar o perfil dev.
DELETE FROM opening_hours
WHERE establishment_id IN ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002',
                           '00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000004');
INSERT INTO opening_hours (establishment_id, day_of_week, opens_at, closes_at)
SELECT cast(hours.id AS uuid), day, cast(hours.opens_at AS time), cast(hours.closes_at AS time)
FROM (VALUES
    ('00000000-0000-4000-8000-000000000001', 1, 5, '09:00', '20:00'),
    ('00000000-0000-4000-8000-000000000001', 6, 6, '08:00', '18:00'),
    ('00000000-0000-4000-8000-000000000002', 1, 5, '08:00', '12:00'),
    ('00000000-0000-4000-8000-000000000002', 1, 5, '14:00', '18:00'),
    ('00000000-0000-4000-8000-000000000003', 2, 6, '10:00', '19:00'),
    ('00000000-0000-4000-8000-000000000004', 1, 6, '08:00', '18:00'),
    ('00000000-0000-4000-8000-000000000004', 7, 7, '09:00', '13:00')
) AS hours (id, first_day, last_day, opens_at, closes_at), generate_series(first_day, last_day) AS day;

--changeset nextserv:007-default-opening-hours
--comment: O horário fixo de antes, para nada mudar nos locais que já existiam.
INSERT INTO opening_hours (establishment_id, day_of_week, opens_at, closes_at)
SELECT e.id, day, '08:00', '18:00'
FROM establishments e, generate_series(1, 7) AS day
WHERE NOT EXISTS (SELECT 1 FROM opening_hours WHERE establishment_id = e.id);
