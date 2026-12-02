import {pool} from '../db/pool.ts'
import type { Queryable } from '../db/pool.ts'
import type { NewTenant,Tenant,TenantRent } from '../models/types.ts';

const TENANT_COLUMNS = `id, first_name AS "firstName", last_name AS "last_name", email,phone,gender,couple_id AS "coupleId", created_at AS "createdAt"`;

export async function create(input: NewTenant, db: Queryable = pool): Promise<Tenant>{
    const {rows} = await db.query<Tenant>(
        `INSERT INTO tenants (first_name, last_name, email, phone, gender, couple_id)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING ${TENANT_COLUMNS}`,
        [input.firstName, input.lastName, input.email, input.phone, input.gender, input.coupleId ?? null]
    );
    return rows[0]!;
}

export async function findById(id: string, db: Queryable = pool): Promise<Tenant | null> {
  const { rows } = await db.query<Tenant>(
    `SELECT ${TENANT_COLUMNS} FROM tenants WHERE id = $1`,
    [id]
  );
  return rows[0] ?? null;
}

export async function findByEmail(email: string, db: Queryable = pool): Promise<Tenant | null> {
  const { rows } = await db.query<Tenant>(
    `SELECT ${TENANT_COLUMNS} FROM tenants WHERE email = $1`,
    [email]
  );
  return rows[0] ?? null;
}

export async function list(
  opts: { limit?: number; offset?: number } = {},
  db: Queryable = pool
): Promise<Tenant[]> {
  const { rows } = await db.query<Tenant>(
    `SELECT ${TENANT_COLUMNS} FROM tenants ORDER BY created_at DESC LIMIT $1 OFFSET $2`,
    [opts.limit ?? 50, opts.offset ?? 0]
  );
  return rows;
}

/** Other people currently staying in the same room as this tenant. */
export async function findRoommates(tenantId: string, db: Queryable = pool): Promise<Tenant[]> {
  const { rows } = await db.query<Tenant>(
    `SELECT ${TENANT_COLUMNS} FROM tenants
     WHERE id IN (
       SELECT other.tenant_id
       FROM stays mine
       JOIN stays other ON other.room_id = mine.room_id
                       AND other.left_on IS NULL
                       AND other.tenant_id <> mine.tenant_id
       WHERE mine.tenant_id = $1 AND mine.left_on IS NULL
     )`,
    [tenantId]
  );
  return rows;
}

/** Monthly rent of the tenant's active stay (couple rent already split per partner). */
export async function getMonthlyRent(tenantId: string, db: Queryable = pool): Promise<TenantRent | null> {
  const { rows } = await db.query<TenantRent>(
    `SELECT tenant_id AS "tenantId", stay_id AS "stayId", monthly_rent AS "monthlyRent"
     FROM tenant_monthly_rent WHERE tenant_id = $1`,
    [tenantId]
  );
  return rows[0] ?? null;
}
