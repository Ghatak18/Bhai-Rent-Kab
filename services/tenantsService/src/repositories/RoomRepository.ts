import { pool } from '../db/pool.ts';
import type { Queryable } from '../db/pool.ts';

import type { Room, RoomOccupancy } from '../models/types.ts';

const ROOM_COLUMNS = `id, property_id AS "propertyId", room_no AS "roomNo", capacity`;

export async function findById(id: number, db: Queryable = pool): Promise<Room | null> {
  const { rows } = await db.query<Room>(`SELECT ${ROOM_COLUMNS} FROM rooms WHERE id = $1`, [id]);
  return rows[0] ?? null;
}

/**
 * Locks the room row until the surrounding transaction ends, so two requests
 * can't both take the last free bed. Only call this with a `tx` from withTransaction.
 */
export async function findByIdForUpdate(id: number, tx: Queryable): Promise<Room | null> {
  const { rows } = await tx.query<Room>(
    `SELECT ${ROOM_COLUMNS} FROM rooms WHERE id = $1 FOR UPDATE`,
    [id]
  );
  return rows[0] ?? null;
}

export async function listByProperty(propertyId: number, db: Queryable = pool): Promise<Room[]> {
  const { rows } = await db.query<Room>(
    `SELECT ${ROOM_COLUMNS} FROM rooms WHERE property_id = $1 ORDER BY room_no`,
    [propertyId]
  );
  return rows;
}

export async function getOccupancy(roomId: number, db: Queryable = pool): Promise<RoomOccupancy | null> {
  const { rows } = await db.query<RoomOccupancy>(
    `SELECT room_id AS id, property_id AS "propertyId", room_no AS "roomNo", capacity,
            occupants, free_beds AS "freeBeds", has_male AS "hasMale",
            has_female AS "hasFemale", has_couple AS "hasCouple"
     FROM room_occupancy WHERE room_id = $1`,
    [roomId]
  );
  return rows[0] ?? null;
}

export async function listOccupancyByProperty(
  propertyId: number,
  db: Queryable = pool
): Promise<RoomOccupancy[]> {
  const { rows } = await db.query<RoomOccupancy>(
    `SELECT room_id AS id, property_id AS "propertyId", room_no AS "roomNo", capacity,
            occupants, free_beds AS "freeBeds", has_male AS "hasMale",
            has_female AS "hasFemale", has_couple AS "hasCouple"
     FROM room_occupancy WHERE property_id = $1 ORDER BY room_no`,
    [propertyId]
  );
  return rows;
}

export async function create(
  input: { propertyId: number; roomNo: string; capacity: number },
  db: Queryable = pool
): Promise<Room> {
  const { rows } = await db.query<Room>(
    `INSERT INTO rooms (property_id, room_no, capacity) VALUES ($1, $2, $3)
     RETURNING ${ROOM_COLUMNS}`,
    [input.propertyId, input.roomNo, input.capacity]
  );
  return rows[0]!;
}

export async function updateCapacity(
  id: number,
  capacity: number,
  db: Queryable = pool
): Promise<Room | null> {
  const { rows } = await db.query<Room>(
    `UPDATE rooms SET capacity = $2 WHERE id = $1 RETURNING ${ROOM_COLUMNS}`,
    [id, capacity]
  );
  return rows[0] ?? null;
}