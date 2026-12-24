--liquibase formatted sql

--changeset nextserv:006-seed-dev context:dev
--comment: Os 4 locais de src/mocks.ts, a cerca de 14, 100, 350 e 1200 m do ponto (-5.7890, -35.2080), em Natal/RN.
INSERT INTO establishments (id, slug, display_name, category, city, district, street, number, zip_code, rating, latitude, longitude) VALUES
    ('00000000-0000-4000-8000-000000000001', 'barbearia', 'Barbearia', 'Barbearia', 'Natal', 'Centro', 'Av. principal', 400, '59000-000', 4.9, -5.789126, -35.208000),
    ('00000000-0000-4000-8000-000000000002', 'clinica', 'Clínica', 'Saúde', 'Natal', 'Centro', 'Av. principal', 400, '59000-000', 4.7, -5.789000, -35.207097),
    ('00000000-0000-4000-8000-000000000003', 'salao', 'Salão de Beleza', 'Salão', 'Natal', 'Centro', 'Av. principal', 400, '59000-000', 4.6, -5.792144, -35.208000),
    ('00000000-0000-4000-8000-000000000004', 'pet-shop', 'Pet Shop', 'Pet', 'Natal', 'Centro', 'Av. principal', 400, '59000-000', 4.5, -5.799780, -35.208000);

INSERT INTO services (id, establishment_id, name, price, duration_minutes) VALUES
    ('00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000001', 'Corte de cabelo', 40, 40),
    ('00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-000000000002', 'Manutenção de aparelho', 120, 60),
    ('00000000-0000-4000-8000-000000000103', '00000000-0000-4000-8000-000000000003', 'Manicure', 35, 60),
    ('00000000-0000-4000-8000-000000000104', '00000000-0000-4000-8000-000000000004', 'Banho e tosa', 45, 90);
