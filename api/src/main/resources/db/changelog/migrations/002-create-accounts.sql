--liquibase formatted sql

--changeset nextserv:002-create-accounts
CREATE TABLE accounts (
    id            UUID         CONSTRAINT pk_accounts PRIMARY KEY,
    username      VARCHAR(100) NOT NULL,
    email         VARCHAR(254) NOT NULL,
    password_hash VARCHAR(100) NOT NULL,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX uk_accounts_email ON accounts (lower(email));
