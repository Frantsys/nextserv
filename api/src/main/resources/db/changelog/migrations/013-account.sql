--liquibase formatted sql

--changeset nextserv:013-personal-data
--comment: phone guarda só os dígitos, com o DDD.
ALTER TABLE accounts
    ADD COLUMN phone          VARCHAR(11),
    ADD COLUMN district       VARCHAR(100),
    ADD COLUMN reminder_email BOOLEAN NOT NULL DEFAULT true;

CREATE TABLE account_people (
    id           UUID         CONSTRAINT pk_account_people PRIMARY KEY,
    account_id   UUID         NOT NULL CONSTRAINT fk_account_people_account REFERENCES accounts (id) ON DELETE CASCADE,
    name         VARCHAR(100) NOT NULL,
    relationship VARCHAR(12)  NOT NULL CONSTRAINT ck_account_people_relationship
        CHECK (relationship IN ('child', 'spouse', 'parent', 'sibling', 'grandparent', 'other')),
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX ix_account_people_account ON account_people (account_id);

--changeset nextserv:013-schedule-person
--comment: person_id nulo é a própria conta. Não é chave estrangeira: tirar a pessoa da família não muda os agendamentos dela, e o id continua separando os horários. account_id fica nulo quando a conta é excluída.
ALTER TABLE schedules
    ADD COLUMN person_id   UUID,
    ADD COLUMN person_name VARCHAR(100),
    ALTER COLUMN account_id DROP NOT NULL,
    DROP CONSTRAINT ex_schedules_account_overlap;

-- Antes valia para a conta inteira; agora, para cada pessoa dela. account_id vem primeiro porque o índice atende às buscas da conta
ALTER TABLE schedules
    ADD CONSTRAINT ex_schedules_account_overlap
        EXCLUDE USING gist (account_id WITH =, (coalesce(person_id, account_id)) WITH =,
                            tsrange(starts_at, ends_at, '[)') WITH &&)
        WHERE (canceled_at IS NULL);

--changeset nextserv:013-removed-establishments
--comment: O local de quem excluiu a conta sai da busca, mas a linha fica: os agendamentos feitos nele a referenciam.
ALTER TABLE establishments
    ADD COLUMN removed_at TIMESTAMPTZ;
