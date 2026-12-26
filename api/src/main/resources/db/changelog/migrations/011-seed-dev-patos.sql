--liquibase formatted sql

--changeset nextserv:011-seed-dev-patos context:dev
--comment: Leva os 4 locais de exemplo de Natal para Patos/PB, com as mesmas distâncias, agora a partir do ponto (-7.0244, -37.2800).
UPDATE establishments
SET city = 'Patos', zip_code = '58700-000', latitude = latitude - 1.2354, longitude = longitude - 2.0720
WHERE city = 'Natal' AND id IN (
    '00000000-0000-4000-8000-000000000001',
    '00000000-0000-4000-8000-000000000002',
    '00000000-0000-4000-8000-000000000003',
    '00000000-0000-4000-8000-000000000004');
