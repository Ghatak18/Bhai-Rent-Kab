-- Up Migration

CREATE TABLE properties(
    id          INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name        VARCHAR(100) NOT NULL UNIQUE,
    kind        VARCHAR(10) NOT NULL CHECK (kind IN('BOYS','GIRLS','COLIVING')),
    couple_room_rent NUMERIC(10,2) CHECK (couple_room_rent>= 0) -- NULL = couples not accepted
);

-- per person monthly rent for each (property,sharing type)

CREATE TABLE rent_plans(
    property_id     INT         NOT NULL REFERENCES properties(id),
    sharing         SMALLINT    NOT NULL CHECK (sharing >0),
    monthly_rent    NUMERIC(10,2)   NOT NULL CHECK(monthly_rent>0),
    PRIMARY KEY (property_id,sharing)  
);

--capasity is editable later; the composite FK gurantees a rent exists fot it
CREATE TABLE rooms(
    id      INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    property_id INT     NOT NULL REFERENCES     properties(id),
    room_no VARCHAR(10) NOT NULL,
    capacity SMALLINT   NOT NULL CHECK(capacity > 0),
    UNIQUE(property_id,room_no),
    FOREIGN KEY(property_id,capacity) REFERENCES rent_plans(property_id,sharing)
);

CREATE TABLE tenants(
    id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    phone   VARCHAR(20) NOT NULL,
    gender     VARCHAR(6)   NOT NULL CHECK (gender IN ('MALE', 'FEMALE')),
    couple_id  UUID,                                   -- same value on both partners
    created_at TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_tenants_couple_id ON tenants (couple_id) WHERE couple_id IS NOT NULL;

CREATE TABLE stays (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id          UUID          NOT NULL REFERENCES tenants(id),
  room_id            INT           NOT NULL REFERENCES rooms(id),
  joined_on          DATE          NOT NULL,
  notice_given_on    DATE,
  left_on            DATE,
  deposit_paid       NUMERIC(10,2) NOT NULL DEFAULT 3000 CHECK (deposit_paid >= 0),
  refundable_deposit NUMERIC(10,2) NOT NULL DEFAULT 1500 CHECK (refundable_deposit >= 0),
  CHECK (refundable_deposit <= deposit_paid),
  CHECK (notice_given_on IS NULL OR notice_given_on >= joined_on),
  CHECK (left_on IS NULL OR left_on >= joined_on),
  CHECK (left_on IS NULL OR notice_given_on IS NULL OR left_on >= notice_given_on)
);
-- a tenant can have only one active stay
CREATE UNIQUE INDEX one_active_stay_per_tenant ON stays (tenant_id) WHERE left_on IS NULL;
CREATE INDEX idx_stays_active_room ON stays (room_id) WHERE left_on IS NULL;


-- Who is in each room right now (used by the placement rules)

CREATE VIEW room_occupancy AS
SELECT r.id          AS room_id,
       r.property_id,
       r.room_no,
       r.capacity,
       COUNT(s.id)::int                                   AS occupants,
       (r.capacity - COUNT(s.id))::int                    AS free_beds,
       COALESCE(BOOL_OR(t.gender = 'MALE'), false)        AS has_male,
       COALESCE(BOOL_OR(t.gender = 'FEMALE'), false)      AS has_female,
       COALESCE(BOOL_OR(t.couple_id IS NOT NULL), false)  AS has_couple
FROM rooms r
LEFT JOIN stays s   ON s.room_id = r.id AND s.left_on IS NULL
LEFT JOIN tenants t ON t.id = s.tenant_id
GROUP BY r.id;


-- What each active tenant owes per month (couple rent is split between partners)
CREATE VIEW tenant_monthly_rent AS
SELECT s.tenant_id,
       s.id AS stay_id,
       CASE WHEN t.couple_id IS NOT NULL
            THEN p.couple_room_rent / 2
            ELSE rp.monthly_rent
       END AS monthly_rent
FROM stays s
JOIN tenants t     ON t.id = s.tenant_id
JOIN rooms r       ON r.id = s.room_id
JOIN properties p  ON p.id = r.property_id
JOIN rent_plans rp ON rp.property_id = r.property_id AND rp.sharing = r.capacity
WHERE s.left_on IS NULL;


-- Deposit refund for tenants who have left (one month's notice rule)
CREATE VIEW stay_deposit_refund AS
SELECT s.id AS stay_id,
       s.tenant_id,
       s.notice_given_on,
       s.left_on,
       (s.notice_given_on IS NOT NULL
         AND s.notice_given_on <= (s.left_on - INTERVAL '1 month')::date) AS refund_eligible,
       CASE WHEN s.notice_given_on IS NOT NULL
             AND s.notice_given_on <= (s.left_on - INTERVAL '1 month')::date
            THEN s.refundable_deposit ELSE 0 END AS refund_amount
FROM stays s
WHERE s.left_on IS NOT NULL;

-- Down Migration

DROP VIEW stay_deposit_refund;
DROP VIEW tenant_monthly_rent;
DROP VIEW room_occupancy;
DROP TABLE stays;
DROP TABLE tenants;
DROP TABLE rooms;
DROP TABLE rent_plans;
DROP TABLE properties;