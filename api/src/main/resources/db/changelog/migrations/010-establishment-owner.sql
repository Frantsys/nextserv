--liquibase formatted sql

--changeset nextserv:010-establishment-owner
--comment: owner_id é a conta que cadastrou o local; os que já existiam ficam sem dono. services.removed_at tira o serviço da busca e dos novos agendamentos sem apagar a linha, que os agendamentos feitos referenciam.
ALTER TABLE establishments
    ADD COLUMN owner_id UUID CONSTRAINT fk_establishments_owner REFERENCES accounts (id);

CREATE INDEX ix_establishments_owner ON establishments (owner_id);

ALTER TABLE services
    ADD COLUMN removed_at TIMESTAMPTZ;
