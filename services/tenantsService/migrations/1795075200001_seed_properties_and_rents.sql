-- Up Migration

INSERT INTO properties (name, kind, couple_room_rent) VALUES
  ('Boys PG',  'BOYS',     NULL),
  ('Girls PG', 'GIRLS',    NULL),
  ('Coliv PG', 'COLIVING', 15000);

INSERT INTO rent_plans (property_id, sharing, monthly_rent)
SELECT p.id, v.sharing, v.rent
FROM properties p
JOIN (VALUES
  ('Boys PG',  1, 14000), ('Boys PG',  2, 7000), ('Boys PG',  3, 5000),
  ('Girls PG', 1, 14500), ('Girls PG', 2, 7500), ('Girls PG', 3, 5500),
  ('Coliv PG', 1, 15000), ('Coliv PG', 2, 8000), ('Coliv PG', 3, 6000)
) AS v(name, sharing, rent) ON v.name = p.name;

-- Down Migration

DELETE FROM rent_plans;
DELETE FROM properties;