--liquibase formatted sql

--changeset nextserv:009-account-access
--comment: Conta criada pelo Google não tem senha. token_version vai no token de acesso: aumentar o número derruba os tokens já emitidos. reset_code_* é o código de recuperação de senha, um por conta e guardado só como HMAC.
ALTER TABLE accounts
    ALTER COLUMN password_hash DROP NOT NULL,
    ADD COLUMN token_version       INTEGER      NOT NULL DEFAULT 0,
    ADD COLUMN email_verified      BOOLEAN      NOT NULL DEFAULT false,
    ADD COLUMN google_sub          VARCHAR(255) CONSTRAINT uk_accounts_google_sub UNIQUE,
    ADD COLUMN reset_code_hash     VARCHAR(64),
    ADD COLUMN reset_code_attempts INTEGER      NOT NULL DEFAULT 0,
    ADD COLUMN reset_code_sent_at  TIMESTAMPTZ;
