--liquibase formatted sql

--changeset nextserv:003-create-establishments
CREATE TABLE establishments (
    id           UUID             CONSTRAINT pk_establishments PRIMARY KEY,
    slug         VARCHAR(120)     NOT NULL CONSTRAINT uk_establishments_slug UNIQUE,
    display_name VARCHAR(120)     NOT NULL,
    category     VARCHAR(60)      NOT NULL,
    city         VARCHAR(100)     NOT NULL,
    district     VARCHAR(100)     NOT NULL,
    street       VARCHAR(150)     NOT NULL,
    number       INTEGER          NOT NULL,
    zip_code     VARCHAR(9)       NOT NULL,
    rating       NUMERIC(2, 1)    NOT NULL CONSTRAINT ck_establishments_rating CHECK (rating BETWEEN 0 AND 5),
    latitude     DOUBLE PRECISION NOT NULL CONSTRAINT ck_establishments_latitude CHECK (latitude BETWEEN -90 AND 90),
    longitude    DOUBLE PRECISION NOT NULL CONSTRAINT ck_establishments_longitude CHECK (longitude BETWEEN -180 AND 180),
    created_at   TIMESTAMPTZ      NOT NULL DEFAULT now()
);

CREATE TABLE services (
    id               UUID           CONSTRAINT pk_services PRIMARY KEY,
    establishment_id UUID           NOT NULL CONSTRAINT fk_services_establishment REFERENCES establishments (id),
    name             VARCHAR(120)   NOT NULL,
    price            NUMERIC(10, 2) NOT NULL CONSTRAINT ck_services_price CHECK (price >= 0),
    duration_minutes INTEGER        NOT NULL CONSTRAINT ck_services_duration CHECK (duration_minutes > 0),
    created_at       TIMESTAMPTZ    NOT NULL DEFAULT now()
);

CREATE INDEX ix_services_establishment ON services (establishment_id);

--changeset nextserv:003-search-indexes
CREATE INDEX ix_establishments_name_search ON establishments USING gin (search_text(display_name) gin_trgm_ops);
CREATE INDEX ix_establishments_category_search ON establishments USING gin (search_text(category) gin_trgm_ops);
CREATE INDEX ix_services_name_search ON services USING gin (search_text(name) gin_trgm_ops);
CREATE INDEX ix_establishments_location ON establishments USING gist (ll_to_earth(latitude, longitude));
