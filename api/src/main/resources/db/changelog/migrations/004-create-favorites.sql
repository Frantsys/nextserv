--liquibase formatted sql

--changeset nextserv:004-create-favorites
CREATE TABLE favorites (
    account_id       UUID        NOT NULL CONSTRAINT fk_favorites_account REFERENCES accounts (id),
    establishment_id UUID        NOT NULL CONSTRAINT fk_favorites_establishment REFERENCES establishments (id),
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT pk_favorites PRIMARY KEY (account_id, establishment_id)
);
