"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.findById = findById;
exports.findByIdForUpdate = findByIdForUpdate;
exports.listByProperty = listByProperty;
exports.getOccupancy = getOccupancy;
exports.listOccupancyByProperty = listOccupancyByProperty;
exports.create = create;
exports.updateCapacity = updateCapacity;
const pool_1 = require("../db/pool");
const ROOM_COLUMNS = `id, property_id AS "propertyId", room_no AS "roomNo", capacity`;
async function findById(id, db = pool_1.pool) {
    const { rows } = await db.query(`SELECT ${ROOM_COLUMNS} FROM rooms WHERE id = $1`, [id]);
    return rows[0] ?? null;
}
/**
 * Locks the room row until the surrounding transaction ends, so two requests
 * can't both take the last free bed. Only call this with a `tx` from withTransaction.
 */
async function findByIdForUpdate(id, tx) {
    const { rows } = await tx.query(`SELECT ${ROOM_COLUMNS} FROM rooms WHERE id = $1 FOR UPDATE`, [id]);
    return rows[0] ?? null;
}
async function listByProperty(propertyId, db = pool_1.pool) {
    const { rows } = await db.query(`SELECT ${ROOM_COLUMNS} FROM rooms WHERE property_id = $1 ORDER BY room_no`, [propertyId]);
    return rows;
}
async function getOccupancy(roomId, db = pool_1.pool) {
    const { rows } = await db.query(`SELECT room_id AS id, property_id AS "propertyId", room_no AS "roomNo", capacity,
            occupants, free_beds AS "freeBeds", has_male AS "hasMale",
            has_female AS "hasFemale", has_couple AS "hasCouple"
     FROM room_occupancy WHERE room_id = $1`, [roomId]);
    return rows[0] ?? null;
}
async function listOccupancyByProperty(propertyId, db = pool_1.pool) {
    const { rows } = await db.query(`SELECT room_id AS id, property_id AS "propertyId", room_no AS "roomNo", capacity,
            occupants, free_beds AS "freeBeds", has_male AS "hasMale",
            has_female AS "hasFemale", has_couple AS "hasCouple"
     FROM room_occupancy WHERE property_id = $1 ORDER BY room_no`, [propertyId]);
    return rows;
}
async function create(input, db = pool_1.pool) {
    const { rows } = await db.query(`INSERT INTO rooms (property_id, room_no, capacity) VALUES ($1, $2, $3)
     RETURNING ${ROOM_COLUMNS}`, [input.propertyId, input.roomNo, input.capacity]);
    return rows[0];
}
async function updateCapacity(id, capacity, db = pool_1.pool) {
    const { rows } = await db.query(`UPDATE rooms SET capacity = $2 WHERE id = $1 RETURNING ${ROOM_COLUMNS}`, [id, capacity]);
    return rows[0] ?? null;
}
