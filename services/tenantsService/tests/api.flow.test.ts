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

const rentOf = async (tenantId: string) => (await api().get(`/internal/tenants/${tenantId}/rent`)).body.monthlyRent;

describe('single tenant lifecycle', () => {
  it('registers a tenant with the standard deposit and a normalised email', async () => {
    const room = await makeRoom(ids.boys, 'B1', 3);
    const res = await api().post('/tenants').send({ ...tenantBody('Ann', 'MALE', room), email: '  ANN@Test.com ' });
    expect(res.status).toBe(201);
    expect(res.body.tenant.email).toBe('ann@test.com');
    expect(res.body.stay).toMatchObject({ depositPaid: 3000, refundableDeposit: 1500, joinedOn: '2026-10-01', leftOn: null });
  });

  it('refuses a duplicate email, whatever its case', async () => {
    const room = await makeRoom(ids.boys, 'B1', 3);
    await api().post('/tenants').send(tenantBody('Ann', 'MALE', room));
    const res = await api().post('/tenants').send({ ...tenantBody('Ann', 'MALE', room), email: 'ANN@test.com' });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('EMAIL_TAKEN');
  });

  it('lists roommates and reflects occupancy', async () => {
    const room = await makeRoom(ids.boys, 'B1', 3);
    const ann = (await api().post('/tenants').send(tenantBody('Ann', 'MALE', room))).body.tenant;
    const bob = (await api().post('/tenants').send(tenantBody('Bob', 'MALE', room))).body.tenant;

    const roommates = await api().get(`/tenants/${ann.id}/roommates`);
    expect(roommates.body.roommates.map((t: { id: string }) => t.id)).toEqual([bob.id]);

    const rooms = await api().get(`/properties/${ids.boys}/rooms`);
    expect(rooms.body.rooms[0]).toMatchObject({ occupants: 2, freeBeds: 1 });
  });

  it('charges the rent of the room\'s sharing type', async () => {
    const plans = (await api().get(`/properties/${ids.boys}/rent-plans`)).body.rentPlans;
    const rent3 = plans.find((p: { sharing: number }) => p.sharing === 3).monthlyRent;
    const room = await makeRoom(ids.boys, 'B1', 3);
    const ann = (await api().post('/tenants').send(tenantBody('Ann', 'MALE', room))).body.tenant;
    expect(await rentOf(ann.id)).toBe(rent3);
  });

  it('refunds the refundable deposit when notice came a month before leaving', async () => {
    const room = await makeRoom(ids.boys, 'B1', 3);
    const ann = (await api().post('/tenants').send(tenantBody('Ann', 'MALE', room))).body.tenant;
    await api().post(`/tenants/${ann.id}/notice`).send({ date: '2026-10-15' }).expect(200);
    const res = await api().post(`/tenants/${ann.id}/move-out`).send({ leftOn: '2026-11-20' });
    expect(res.status).toBe(200);
    expect(res.body.refund).toMatchObject({ refundEligible: true, refundAmount: 1500 });
  });

  it('refunds nothing when the notice was late or never given', async () => {
    const room = await makeRoom(ids.boys, 'B1', 3);
    const ann = (await api().post('/tenants').send(tenantBody('Ann', 'MALE', room))).body.tenant;
    const bob = (await api().post('/tenants').send(tenantBody('Bob', 'MALE', room))).body.tenant;

    await api().post(`/tenants/${ann.id}/notice`).send({ date: '2026-11-10' });
    const late = await api().post(`/tenants/${ann.id}/move-out`).send({ leftOn: '2026-11-20' });
    expect(late.body.refund).toMatchObject({ refundEligible: false, refundAmount: 0 });

    const none = await api().post(`/tenants/${bob.id}/move-out`).send({ leftOn: '2026-11-20' });
    expect(none.body.refund).toMatchObject({ refundEligible: false, refundAmount: 0 });
  });

  it('frees the bed and stops charging rent after move-out', async () => {
    const room = await makeRoom(ids.boys, 'B1', 1);
    const ann = (await api().post('/tenants').send(tenantBody('Ann', 'MALE', room))).body.tenant;
    await api().post(`/tenants/${ann.id}/move-out`).send({ leftOn: '2026-11-20' }).expect(200);

    expect((await api().get(`/internal/tenants/${ann.id}/rent`)).status).toBe(404);
    expect((await api().post(`/tenants/${ann.id}/move-out`).send({ leftOn: '2026-11-21' })).status).toBe(404);
    const next = await api().post('/tenants').send(tenantBody('Bob', 'MALE', room));
    expect(next.status).toBe(201); // the bed is free again
  });

  it('rejects a second notice and nonsensical dates', async () => {
    const room = await makeRoom(ids.boys, 'B1', 3);
    const ann = (await api().post('/tenants').send(tenantBody('Ann', 'MALE', room))).body.tenant;
    await api().post(`/tenants/${ann.id}/notice`).send({ date: '2026-10-15' }).expect(200);
    expect((await api().post(`/tenants/${ann.id}/notice`).send({ date: '2026-10-16' })).body.code).toBe('NOTICE_ALREADY_GIVEN');
    expect((await api().post(`/tenants/${ann.id}/move-out`).send({ leftOn: '2026-10-10' })).body.code).toBe('LEAVING_BEFORE_NOTICE');
  });
});

describe('couples', () => {
  it('registers both partners with one coupleId and splits the couple rent', async () => {
    const room = await makeRoom(ids.coliv, 'C1', 2);
    const res = await api().post('/tenants/couples').send(coupleBody(room));
    expect(res.status).toBe(201);
    const [kit, liz] = res.body.residents.map((r: { tenant: { id: string; coupleId: string } }) => r.tenant);
    expect(kit.coupleId).toBeTruthy();
    expect(kit.coupleId).toBe(liz.coupleId);

    const coupleRent = (await api().get('/properties')).body.properties.find((p: { kind: string }) => p.kind === 'COLIVING').coupleRoomRent;
    expect(await rentOf(kit.id)).toBe(coupleRent / 2);
  });

  it('saves neither partner when the second email is already taken', async () => {
    const room = await makeRoom(ids.coliv, 'C1', 2);
    const other = await makeRoom(ids.coliv, 'C2', 2);
    await api().post('/tenants').send({ ...tenantBody('Liz', 'FEMALE', other) }); // liz@test.com exists
    const res = await api().post('/tenants/couples').send(coupleBody(room));
    expect(res.status).toBe(409);
    const { rows } = await pool.query("SELECT 1 FROM tenants WHERE email = 'kit@test.com'");
    expect(rows).toHaveLength(0);
  });

  it('flags the remaining partner when one leaves', async () => {
    const room = await makeRoom(ids.coliv, 'C1', 2);
    const [kit] = (await api().post('/tenants/couples').send(coupleBody(room))).body.residents;
    const res = await api().post(`/tenants/${kit.tenant.id}/move-out`).send({ leftOn: '2026-11-20' });
    expect(res.body.remainingPartner.firstName).toBe('Liz');
  });

  it('keeps a couple\'s room a double room', async () => {
    const room = await makeRoom(ids.coliv, 'C1', 2);
    await api().post('/tenants/couples').send(coupleBody(room));
    const res = await api().patch(`/rooms/${room}`).send({ capacity: 3 });
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('COUPLE_ROOM_MUST_STAY_DOUBLE');
  });
});

describe('placement over HTTP', () => {
  it.each([
    ['a woman into the boys PG', 'boys', 'FEMALE', 'PROPERTY_GENDER_MISMATCH'],
    ['a man into the girls PG', 'girls', 'MALE', 'PROPERTY_GENDER_MISMATCH'],
  ] as const)('%s is refused', async (_label, property, gender, code) => {
    const room = await makeRoom(ids[property], 'R1', 2);
    const res = await api().post('/tenants').send(tenantBody('Pat', gender, room));
    expect(res.status).toBe(422);
    expect(res.body.code).toBe(code);
  });

  it('keeps coliv rooms single-gender', async () => {
    const room = await makeRoom(ids.coliv, 'T1', 3);
    await api().post('/tenants').send(tenantBody('Eve', 'FEMALE', room)).expect(201);
    expect((await api().post('/tenants').send(tenantBody('Gus', 'MALE', room))).body.code).toBe('ROOM_GENDER_MISMATCH');
    await api().post('/tenants').send(tenantBody('Fay', 'FEMALE', room)).expect(201);
  });

  it('refuses couples where they are not accepted, and when the room is wrong', async () => {
    const boysRoom = await makeRoom(ids.boys, 'B1', 2);
    const triple = await makeRoom(ids.coliv, 'T1', 3);
    expect((await api().post('/tenants/couples').send(coupleBody(boysRoom))).body.code).toBe('COUPLES_NOT_ALLOWED');
    expect((await api().post('/tenants/couples').send(coupleBody(triple))).body.code).toBe('COUPLE_NEEDS_DOUBLE_ROOM');
  });
});

describe('rent and capacity', () => {
  it('applies a rent change to existing tenants, then restores it', async () => {
    const plans = (await api().get(`/properties/${ids.boys}/rent-plans`)).body.rentPlans;
    const original = plans.find((p: { sharing: number }) => p.sharing === 3).monthlyRent;
    const room = await makeRoom(ids.boys, 'B1', 3);
    const ann = (await api().post('/tenants').send(tenantBody('Ann', 'MALE', room))).body.tenant;
    try {
      await api().put(`/properties/${ids.boys}/rent-plans/3`).send({ monthlyRent: original + 500 }).expect(200);
      expect(await rentOf(ann.id)).toBe(original + 500);
    } finally {
      await api().put(`/properties/${ids.boys}/rent-plans/3`).send({ monthlyRent: original });
    }
    expect(await rentOf(ann.id)).toBe(original);
  });

  it('makes rent follow the room\'s capacity', async () => {
    const plans = (await api().get(`/properties/${ids.boys}/rent-plans`)).body.rentPlans;
    const rent = (n: number) => plans.find((p: { sharing: number }) => p.sharing === n).monthlyRent;
    const room = await makeRoom(ids.boys, 'B1', 3);
    const ann = (await api().post('/tenants').send(tenantBody('Ann', 'MALE', room))).body.tenant;
    await api().patch(`/rooms/${room}`).send({ capacity: 2 }).expect(200);
    expect(await rentOf(ann.id)).toBe(rent(2));
  });

  it('refuses to shrink a room below its occupants', async () => {
    const room = await makeRoom(ids.boys, 'B1', 3);
    await api().post('/tenants').send(tenantBody('Ann', 'MALE', room));
    await api().post('/tenants').send(tenantBody('Bob', 'MALE', room));
    const res = await api().patch(`/rooms/${room}`).send({ capacity: 1 });
    expect(res.body.code).toBe('CAPACITY_BELOW_OCCUPANTS');
  });

  it('needs a rent plan before a new sharing type can be used', async () => {
    const denied = await api().post(`/properties/${ids.boys}/rooms`).send({ roomNo: 'Q1', capacity: 9 });
    expect(denied.body.code).toBe('NO_RENT_PLAN');
  });
});

describe('error contract', () => {
  it.each([
    ['invalid body', 'post', '/tenants', { firstName: '', email: 'nope', gender: 'X', roomId: 'abc' }, 400, 'VALIDATION_ERROR'],
    ['bad uuid', 'get', '/tenants/not-a-uuid', undefined, 400, 'VALIDATION_ERROR'],
    ['unknown tenant', 'get', '/tenants/00000000-0000-4000-8000-000000000000', undefined, 404, 'NOT_FOUND'],
    ['unknown route', 'get', '/nope', undefined, 404, 'NOT_FOUND'],
    ['impossible date', 'post', '/tenants/00000000-0000-4000-8000-000000000000/notice', { date: '2026-02-30' }, 400, 'VALIDATION_ERROR'],
    ['unknown room', 'patch', '/rooms/99999', { capacity: 2 }, 404, 'NOT_FOUND'],
  ] as const)('%s returns %i %s', async (_label, method, path, body, status, code) => {
    const res = await api()[method](path).send(body as object | undefined);
    expect(res.status).toBe(status);
    expect(res.body.code).toBe(code);
  });

  it('answers malformed JSON with a 400', async () => {
    const res = await api().post('/tenants').set('Content-Type', 'application/json').send('{bad json');
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('BAD_REQUEST');
  });
});