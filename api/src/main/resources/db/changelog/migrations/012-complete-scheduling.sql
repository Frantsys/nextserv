--liquibase formatted sql

--changeset nextserv:012-establishment-contact
--comment: phone guarda só os dígitos, com o DDD.
ALTER TABLE establishments
    ADD COLUMN phone       VARCHAR(11),
    ADD COLUMN description VARCHAR(500);

--changeset nextserv:012-schedule-changes
--comment: canceled_by é quem cancelou, customer ou owner; só o dono informa o motivo. reminded_at é gravado antes de o lembrete sair, para ele nunca sair duas vezes; quem marca com menos de 24 h já nasce com ele.
ALTER TABLE schedules
    ADD COLUMN comment       VARCHAR(500),
    ADD COLUMN reminded_at   TIMESTAMPTZ,
    ADD COLUMN canceled_by   VARCHAR(8) CONSTRAINT ck_schedules_canceled_by CHECK (canceled_by IN ('customer', 'owner')),
    ADD COLUMN cancel_reason VARCHAR(300);

UPDATE schedules SET canceled_by = 'customer' WHERE canceled_at IS NOT NULL;

CREATE INDEX ix_schedules_reviews ON schedules (establishment_id, starts_at DESC) WHERE comment IS NOT NULL;
CREATE INDEX ix_schedules_reminders ON schedules (starts_at) WHERE canceled_at IS NULL AND reminded_at IS NULL;
