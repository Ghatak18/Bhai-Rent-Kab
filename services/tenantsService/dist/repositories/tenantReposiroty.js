"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.create = create;
exports.findById = findById;
exports.findByEmail = findByEmail;
exports.list = list;
exports.findRoommates = findRoommates;
exports.getMonthlyRent = getMonthlyRent;
const pool_1 = require("../db/pool");
const TENANT_COLUMNS = `id, first_name AS "firstName", last_name AS "last_name", email,phone,gender,couple_id AS "coupleId", created_at AS "createdAt"`;
async function create(input, db = pool_1.pool) {
    const { rows } = await db.query(`INSERT INTO tenants (first_name, last_name, email, phone, gender, couple_id)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING ${TENANT_COLUMNS}`, [input.firstName, input.lastName, input.email, input.phone, input.gender, input.coupleId ?? null]);
    return rows[0];
}
async function findById(id, db = pool_1.pool) {
    const { rows } = await db.query(`SELECT ${TENANT_COLUMNS} FROM tenants WHERE id = $1`, [id]);
    return rows[0] ?? null;
}
async function findByEmail(email, db = pool_1.pool) {
    const { rows } = await db.query(`SELECT ${TENANT_COLUMNS} FROM tenants WHERE email = $1`, [email]);
    return rows[0] ?? null;
}
async function list(opts = {}, db = pool_1.pool) {
    const { rows } = await db.query(`SELECT ${TENANT_COLUMNS} FROM tenants ORDER BY created_at DESC LIMIT $1 OFFSET $2`, [opts.limit ?? 50, opts.offset ?? 0]);
    return rows;
}
/** Other people currently staying in the same room as this tenant. */
async function findRoommates(tenantId, db = pool_1.pool) {
    const { rows } = await db.query(`SELECT ${TENANT_COLUMNS} FROM tenants
     WHERE id IN (
       SELECT other.tenant_id
       FROM stays mine
       JOIN stays other ON other.room_id = mine.room_id
                       AND other.left_on IS NULL
                       AND other.tenant_id <> mine.tenant_id
       WHERE mine.tenant_id = $1 AND mine.left_on IS NULL
     )`, [tenantId]);
    return rows;
}
/** Monthly rent of the tenant's active stay (couple rent already split per partner). */
async function getMonthlyRent(tenantId, db = pool_1.pool) {
    const { rows } = await db.query(`SELECT tenant_id AS "tenantId", stay_id AS "stayId", monthly_rent AS "monthlyRent"
     FROM tenant_monthly_rent WHERE tenant_id = $1`, [tenantId]);
    return rows[0] ?? null;
}
