"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.create = create;
exports.findActiveByTenant = findActiveByTenant;
exports.listActiveByRoom = listActiveByRoom;
exports.listByTenant = listByTenant;
exports.giveNotice = giveNotice;
exports.moveOut = moveOut;
exports.getDepositRefund = getDepositRefund;
const pool_1 = require("../db/pool");
const STAY_COLUMNS = `id, tenant_id AS "tenantId", room_id AS "roomId", joined_on AS "joinedOn",
  notice_given_on AS "noticeGivenOn", left_on AS "leftOn",
  deposit_paid AS "depositPaid", refundable_deposit AS "refundableDeposit"`;
async function create(input, db = pool_1.pool) {
    const { rows } = await db.query(`INSERT INTO stays (tenant_id, room_id, joined_on, deposit_paid, refundable_deposit)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING ${STAY_COLUMNS}`, [input.tenantId, input.roomId, input.joinedOn, input.depositPaid, input.refundableDeposit]);
    return rows[0];
}
async function findActiveByTenant(tenantId, db = pool_1.pool) {
    const { rows } = await db.query(`SELECT ${STAY_COLUMNS} FROM stays WHERE tenant_id = $1 AND left_on IS NULL`, [tenantId]);
    return rows[0] ?? null;
}
async function listActiveByRoom(roomId, db = pool_1.pool) {
    const { rows } = await db.query(`SELECT ${STAY_COLUMNS} FROM stays WHERE room_id = $1 AND left_on IS NULL`, [roomId]);
    return rows;
}
async function listByTenant(tenantId, db = pool_1.pool) {
    const { rows } = await db.query(`SELECT ${STAY_COLUMNS} FROM stays WHERE tenant_id = $1 ORDER BY joined_on DESC`, [tenantId]);
    return rows;
}
/** Records the notice date. Returns null if the stay is missing, already ended, or notice was already given. */
async function giveNotice(stayId, date, db = pool_1.pool) {
    const { rows } = await db.query(`UPDATE stays SET notice_given_on = $2
     WHERE id = $1 AND left_on IS NULL AND notice_given_on IS NULL
     RETURNING ${STAY_COLUMNS}`, [stayId, date]);
    return rows[0] ?? null;
}
async function moveOut(stayId, leftOn, db = pool_1.pool) {
    const { rows } = await db.query(`UPDATE stays SET left_on = $2 WHERE id = $1 AND left_on IS NULL
     RETURNING ${STAY_COLUMNS}`, [stayId, leftOn]);
    return rows[0] ?? null;
}
async function getDepositRefund(stayId, db = pool_1.pool) {
    const { rows } = await db.query(`SELECT stay_id AS "stayId", tenant_id AS "tenantId",
            notice_given_on AS "noticeGivenOn", left_on AS "leftOn",
            refund_eligible AS "refundEligible", refund_amount AS "refundAmount"
     FROM stay_deposit_refund WHERE stay_id = $1`, [stayId]);
    return rows[0] ?? null;
}
