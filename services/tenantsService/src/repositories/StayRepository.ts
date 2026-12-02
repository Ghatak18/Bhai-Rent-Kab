import {pool} from '../db/pool.ts'
import type {Queryable} from '../db/pool.ts'

import type { DepositRefund,NewStay,Stay } from '../models/types.js'

const STAY_COLUMNS = `id, tenant_id AS "tenantId", room_id AS "roomId", joined_on AS "joinedOn",
  notice_given_on AS "noticeGivenOn", left_on AS "leftOn",
  deposit_paid AS "depositPaid", refundable_deposit AS "refundableDeposit"`;


export async function create(input: NewStay, db: Queryable = pool): Promise<Stay> {
  const { rows } = await db.query<Stay>(
    `INSERT INTO stays (tenant_id, room_id, joined_on, deposit_paid, refundable_deposit)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING ${STAY_COLUMNS}`,
    [input.tenantId, input.roomId, input.joinedOn, input.depositPaid, input.refundableDeposit]
  );
  return rows[0]!;
}

export async function findActiveByTenant(tenantId: string, db: Queryable = pool): Promise<Stay | null> {
  const { rows } = await db.query<Stay>(
    `SELECT ${STAY_COLUMNS} FROM stays WHERE tenant_id = $1 AND left_on IS NULL`,
    [tenantId]
  );
  return rows[0] ?? null;
}

export async function listActiveByRoom(roomId: number, db: Queryable = pool): Promise<Stay[]> {
  const { rows } = await db.query<Stay>(
    `SELECT ${STAY_COLUMNS} FROM stays WHERE room_id = $1 AND left_on IS NULL`,
    [roomId]
  );
  return rows;
}

export async function listByTenant(tenantId: string, db: Queryable = pool): Promise<Stay[]> {
  const { rows } = await db.query<Stay>(
    `SELECT ${STAY_COLUMNS} FROM stays WHERE tenant_id = $1 ORDER BY joined_on DESC`,
    [tenantId]
  );
  return rows;
}

/** Records the notice date. Returns null if the stay is missing, already ended, or notice was already given. */
export async function giveNotice(stayId: string, date: string, db: Queryable = pool): Promise<Stay | null> {
  const { rows } = await db.query<Stay>(
    `UPDATE stays SET notice_given_on = $2
     WHERE id = $1 AND left_on IS NULL AND notice_given_on IS NULL
     RETURNING ${STAY_COLUMNS}`,
    [stayId, date]
  );
  return rows[0] ?? null;
}

export async function moveOut(stayId: string, leftOn: string, db: Queryable = pool): Promise<Stay | null> {
  const { rows } = await db.query<Stay>(
    `UPDATE stays SET left_on = $2 WHERE id = $1 AND left_on IS NULL
     RETURNING ${STAY_COLUMNS}`,
    [stayId, leftOn]
  );
  return rows[0] ?? null;
}

export async function getDepositRefund(stayId: string, db: Queryable = pool): Promise<DepositRefund | null> {
  const { rows } = await db.query<DepositRefund>(
    `SELECT stay_id AS "stayId", tenant_id AS "tenantId",
            notice_given_on AS "noticeGivenOn", left_on AS "leftOn",
            refund_eligible AS "refundEligible", refund_amount AS "refundAmount"
     FROM stay_deposit_refund WHERE stay_id = $1`,
    [stayId]
  );
  return rows[0] ?? null;
}