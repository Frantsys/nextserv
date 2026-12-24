--liquibase formatted sql

--changeset nextserv:005-create-schedules
--comment: starts_at/ends_at são hora local (app.timezone). Nome, preço e duração são cópias do serviço no momento do agendamento. Os índices das constraints EXCLUDE já atendem às buscas por estabelecimento e por cliente.
CREATE TABLE schedules (
    id                       UUID           CONSTRAINT pk_schedules PRIMARY KEY,
    account_id               UUID           NOT NULL CONSTRAINT fk_schedules_account REFERENCES accounts (id),
    establishment_id         UUID           NOT NULL CONSTRAINT fk_schedules_establishment REFERENCES establishments (id),
    service_id               UUID           NOT NULL CONSTRAINT fk_schedules_service REFERENCES services (id),
    service_name             VARCHAR(120)   NOT NULL,
    service_price            NUMERIC(10, 2) NOT NULL,
    service_duration_minutes INTEGER        NOT NULL,
    starts_at                TIMESTAMP      NOT NULL,
    ends_at                  TIMESTAMP      NOT NULL,
    canceled_at              TIMESTAMPTZ,
    created_at               TIMESTAMPTZ    NOT NULL DEFAULT now(),
    CONSTRAINT ck_schedules_period CHECK (ends_at > starts_at),
    CONSTRAINT ex_schedules_establishment_overlap
        EXCLUDE USING gist (establishment_id WITH =, tsrange(starts_at, ends_at, '[)') WITH &&)
        WHERE (canceled_at IS NULL),
    CONSTRAINT ex_schedules_account_overlap
        EXCLUDE USING gist (account_id WITH =, tsrange(starts_at, ends_at, '[)') WITH &&)
        WHERE (canceled_at IS NULL)
);
