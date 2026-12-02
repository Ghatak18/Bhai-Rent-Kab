import { pool } from '../db/pool.ts';
import type { Queryable } from '../db/pool.ts';

import type { Property, RentPlan } from '../models/types.ts';

const PROPERTY_COLUMNS = `id, name, kind, couple_room_rent AS "coupleRoomRent"`;
const PLAN_COLUMNS = `property_id AS "propertyId", sharing, monthly_rent AS "monthlyRent"`;

export async function list(db: Queryable = pool): Promise<Property[]> {
  const { rows } = await db.query<Property>(
    `SELECT ${PROPERTY_COLUMNS} FROM properties ORDER BY id`
  );
  return rows;
}

export async function findById(id: number, db: Queryable = pool): Promise<Property | null> {
  const { rows } = await db.query<Property>(
    `SELECT ${PROPERTY_COLUMNS} FROM properties WHERE id = $1`,
    [id]
  );
  return rows[0] ?? null;
}

export async function listRentPlans(propertyId: number, db: Queryable = pool): Promise<RentPlan[]> {
  const { rows } = await db.query<RentPlan>(
    `SELECT ${PLAN_COLUMNS} FROM rent_plans WHERE property_id = $1 ORDER BY sharing`,
    [propertyId]
  );
  return rows;
}

export async function updateRentPlan(
  propertyId: number,
  sharing: number,
  monthlyRent: number,
  db: Queryable = pool
): Promise<RentPlan | null> {
  const { rows } = await db.query<RentPlan>(
    `UPDATE rent_plans SET monthly_rent = $3
     WHERE property_id = $1 AND sharing = $2
     RETURNING ${PLAN_COLUMNS}`,
    [propertyId, sharing, monthlyRent]
  );
  return rows[0] ?? null;
}

/** Creates the plan for this sharing type, or updates its rent if it already exists. */
export async function upsertRentPlan(
  propertyId: number,
  sharing: number,
  monthlyRent: number,
  db: Queryable = pool
): Promise<RentPlan> {
  const { rows } = await db.query<RentPlan>(
    `INSERT INTO rent_plans (property_id, sharing, monthly_rent) VALUES ($1, $2, $3)
     ON CONFLICT (property_id, sharing) DO UPDATE SET monthly_rent = EXCLUDED.monthly_rent
     RETURNING ${PLAN_COLUMNS}`,
    [propertyId, sharing, monthlyRent]
  );
  return rows[0]!;
}