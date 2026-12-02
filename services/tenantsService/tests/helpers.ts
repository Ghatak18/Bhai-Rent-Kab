import request from 'supertest';
import { app } from '../src/app.ts';
import { pool } from '../src/db/pool.ts';

export const api = () => request(app);

/**
 * WIPES stays, tenants and rooms (properties and rent plans are seed data and are kept).
 * These tests run against the database in your .env, so do not point them at data you care about.
 */
export async function resetDb(): Promise<void> {
  await pool.query('TRUNCATE stays, tenants, rooms RESTART IDENTITY CASCADE');
}

export async function propertyIds(): Promise<{ boys: number; girls: number; coliv: number }> {
  const { rows } = await pool.query<{ id: number; kind: string }>('SELECT id, kind FROM properties');
  const id = (kind: string) => rows.find((r) => r.kind === kind)!.id;
  return { boys: id('BOYS'), girls: id('GIRLS'), coliv: id('COLIVING') };
}

export async function makeRoom(propertyId: number, roomNo: string, capacity: number): Promise<number> {
  const res = await api().post(`/properties/${propertyId}/rooms`).send({ roomNo, capacity });
  if (res.status !== 201) throw new Error(`Could not create room ${roomNo}: ${JSON.stringify(res.body)}`);
  return res.body.room.id;
}

export const personBody = (name: string, gender: 'MALE' | 'FEMALE') => ({
  firstName: name,
  lastName: 'Test',
  email: `${name.toLowerCase()}@test.com`,
  phone: '9876543210',
  gender,
});

export const tenantBody = (name: string, gender: 'MALE' | 'FEMALE', roomId: number, joinedOn = '2026-10-01') => ({
  ...personBody(name, gender),
  roomId,
  joinedOn,
});

export const coupleBody = (roomId: number, joinedOn = '2026-10-01') => ({
  partners: [personBody('Kit', 'MALE'), personBody('Liz', 'FEMALE')],
  roomId,
  joinedOn,
});

export { pool };