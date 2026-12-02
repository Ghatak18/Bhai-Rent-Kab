import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { api, coupleBody, makeRoom, personBody, pool, propertyIds, resetDb, tenantBody } from './helpers.ts';

let ids: Awaited<ReturnType<typeof propertyIds>>;

beforeEach(async () => {
  await resetDb();
  ids = await propertyIds();
});
afterAll(async () => {
  await pool.end();
});

describe('concurrent registrations', () => {
  it('gives the last bed to exactly one of several simultaneous requests', async () => {
    const room = await makeRoom(ids.boys, 'B1', 1);
    const results = await Promise.all(
      ['P1', 'P2', 'P3', 'P4', 'P5'].map((n) => api().post('/tenants').send(tenantBody(n, 'MALE', room)))
    );
    expect(results.filter((r) => r.status === 201)).toHaveLength(1);
    const losers = results.filter((r) => r.status !== 201);
    expect(losers).toHaveLength(4);
    expect(new Set(losers.map((r) => r.body.code))).toEqual(new Set(['ROOM_FULL']));

    const { rows } = await pool.query('SELECT count(*)::int AS n FROM stays WHERE left_on IS NULL');
    expect(rows[0].n).toBe(1);
  });

  it('creates only one tenant when the same email is submitted twice at once', async () => {
    const room = await makeRoom(ids.boys, 'B1', 3);
    const results = await Promise.all([
      api().post('/tenants').send(tenantBody('Ann', 'MALE', room)),
      api().post('/tenants').send(tenantBody('Ann', 'MALE', room)),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    const { rows } = await pool.query("SELECT count(*)::int AS n FROM tenants WHERE email = 'ann@test.com'");
    expect(rows[0].n).toBe(1);
  });

  it('never mixes a couple with strangers when they race for one double room', async () => {
    const room = await makeRoom(ids.coliv, 'C1', 2);
    await Promise.all([
      api().post('/tenants/couples').send(coupleBody(room)),
      api().post('/tenants').send({ ...personBody('Sol', 'MALE'), roomId: room, joinedOn: '2026-10-01' }),
      api().post('/tenants').send({ ...personBody('Una', 'FEMALE'), roomId: room, joinedOn: '2026-10-01' }),
    ]);
    const { rows } = await pool.query(
      `SELECT count(*)::int AS occupants,
              count(*) FILTER (WHERE t.couple_id IS NOT NULL)::int AS coupled
       FROM stays s JOIN tenants t ON t.id = s.tenant_id
       WHERE s.room_id = $1 AND s.left_on IS NULL`,
      [room]
    );
    const { occupants, coupled } = rows[0];
    expect(occupants).toBeLessThanOrEqual(2);
    expect(coupled === 0 || coupled === occupants).toBe(true); // a couple, or no couple at all
  });
});