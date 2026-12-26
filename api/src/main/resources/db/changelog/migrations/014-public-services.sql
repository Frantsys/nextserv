--liquibase formatted sql

--changeset nextserv:014-public-places
--comment: Órgãos públicos de Patos. Campo nulo é o que a fonte não informa. phone e whatsapp guardam só os dígitos; phone pode ser curto, como 135.
CREATE TABLE public_places (
    id         UUID             CONSTRAINT pk_public_places PRIMARY KEY,
    type       VARCHAR(20)      NOT NULL CONSTRAINT ck_public_places_type
        CHECK (type IN ('clinic', 'health', 'social', 'documents', 'justice', 'safety', 'citizen')),
    name       VARCHAR(120)     NOT NULL CONSTRAINT uq_public_places_name UNIQUE,
    address    VARCHAR(200),
    phone      VARCHAR(11)      CONSTRAINT ck_public_places_phone CHECK (phone ~ '^[0-9]{3,11}$'),
    whatsapp   VARCHAR(11)      CONSTRAINT ck_public_places_whatsapp CHECK (whatsapp ~ '^[0-9]{10,11}$'),
    hours      VARCHAR(100),
    latitude   DOUBLE PRECISION,
    longitude  DOUBLE PRECISION,
    services   TEXT[]           NOT NULL DEFAULT '{}',
    note       VARCHAR(200),
    source     VARCHAR(200)     NOT NULL,
    checked_on DATE             NOT NULL,
    CONSTRAINT ck_public_places_position CHECK ((latitude IS NULL) = (longitude IS NULL))
);

--changeset nextserv:014-public-guides
--comment: Guias "Como fazer". O id aparece no endereço da página.
CREATE TABLE public_guides (
    id         VARCHAR(60)  CONSTRAINT pk_public_guides PRIMARY KEY,
    title      VARCHAR(120) NOT NULL,
    audience   TEXT         NOT NULL,
    documents  TEXT[]       NOT NULL,
    cost       TEXT         NOT NULL,
    steps      TEXT         NOT NULL,
    source     VARCHAR(200) NOT NULL,
    checked_on DATE         NOT NULL
);
