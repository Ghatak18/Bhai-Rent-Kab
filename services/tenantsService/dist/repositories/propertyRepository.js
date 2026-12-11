"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.list = list;
exports.findById = findById;
exports.listRentPlans = listRentPlans;
exports.updateRentPlan = updateRentPlan;
exports.upsertRentPlan = upsertRentPlan;
const pool_1 = require("../db/pool");
const PROPERTY_COLUMNS = `id, name, kind, couple_room_rent AS "coupleRoomRent"`;
const PLAN_COLUMNS = `property_id AS "propertyId", sharing, monthly_rent AS "monthlyRent"`;
async function list(db = pool_1.pool) {
    const { rows } = await db.query(`SELECT ${PROPERTY_COLUMNS} FROM properties ORDER BY id`);
    return rows;
}
async function findById(id, db = pool_1.pool) {
    const { rows } = await db.query(`SELECT ${PROPERTY_COLUMNS} FROM properties WHERE id = $1`, [id]);
    return rows[0] ?? null;
}
async function listRentPlans(propertyId, db = pool_1.pool) {
    const { rows } = await db.query(`SELECT ${PLAN_COLUMNS} FROM rent_plans WHERE property_id = $1 ORDER BY sharing`, [propertyId]);
    return rows;
}
async function updateRentPlan(propertyId, sharing, monthlyRent, db = pool_1.pool) {
    const { rows } = await db.query(`UPDATE rent_plans SET monthly_rent = $3
     WHERE property_id = $1 AND sharing = $2
     RETURNING ${PLAN_COLUMNS}`, [propertyId, sharing, monthlyRent]);
    return rows[0] ?? null;
}
/** Creates the plan for this sharing type, or updates its rent if it already exists. */
async function upsertRentPlan(propertyId, sharing, monthlyRent, db = pool_1.pool) {
    const { rows } = await db.query(`INSERT INTO rent_plans (property_id, sharing, monthly_rent) VALUES ($1, $2, $3)
     ON CONFLICT (property_id, sharing) DO UPDATE SET monthly_rent = EXCLUDED.monthly_rent
     RETURNING ${PLAN_COLUMNS}`, [propertyId, sharing, monthlyRent]);
    return rows[0];
}
