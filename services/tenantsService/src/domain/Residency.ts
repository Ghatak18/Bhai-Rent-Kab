
import { randomUUID } from 'node:crypto';
import type { Queryable } from '../db/pool.ts';
import { withTransaction } from '../db/pool.ts';

import { constraintName, isUniqueViolation } from '../db/Errors.ts';
import * as propertyRepository from '../repositories/PropertyRepository.ts';
import * as roomRepository from '../repositories/RoomRepository.ts';
import * as tenantRepository from '../repositories/TenantReposiroty.ts';
import * as stayRepository from '../repositories/StayRepository.ts';
import type { DepositRefund, NewTenant, Property, RoomOccupancy, Stay, Tenant } from '../models/types.ts';
import { ConflictError, NotFoundError, RuleViolationError } from './Errors.ts';
import { DEPOSIT } from './Policy.ts';
import type {  PlacementRequest } from './Placement.ts';
import { checkPlacement } from './Placement.ts';



export type TenantDetails = Omit<NewTenant, 'coupleId'>;
type Resident = { tenant: Tenant; stay: Stay };

/** Locks the room, then loads the property and current occupancy under that lock. */
async function loadRoomContext(
  roomId: number,
  tx: Queryable
): Promise<{ property: Property; occupancy: RoomOccupancy }> {
  const room = await roomRepository.findByIdForUpdate(roomId, tx);
  if (!room) throw new NotFoundError('Room', roomId);
  const property = await propertyRepository.findById(room.propertyId, tx);
  const occupancy = await roomRepository.getOccupancy(roomId, tx);
  if (!property || !occupancy) throw new NotFoundError('Room', roomId);
  return { property, occupancy };
}

function assertPlacement(property: Property, occupancy: RoomOccupancy, request: PlacementRequest): void {
  const verdict = checkPlacement(property, occupancy, request);
  if (!verdict.ok) throw new RuleViolationError(verdict.code, verdict.reason);
}

async function createResident(
  details: NewTenant,
  roomId: number,
  joinedOn: string,
  tx: Queryable
): Promise<Resident> {
  let tenant: Tenant;
  try {
    tenant = await tenantRepository.create(details, tx);
  } catch (err) {
    if (isUniqueViolation(err) && constraintName(err) === 'tenants_email_key') {
      throw new ConflictError('EMAIL_TAKEN', `A tenant with email ${details.email} already exists`);
    }
    throw err;
  }
  const stay = await stayRepository.create(
    {
      tenantId: tenant.id,
      roomId,
      joinedOn,
      depositPaid: DEPOSIT.paid,
      refundableDeposit: DEPOSIT.refundable,
    },
    tx
  );
  return { tenant, stay };
}

/** Registers one tenant and places them in a room. All or nothing. */
export function registerTenant(input: {
  tenant: TenantDetails;
  roomId: number;
  joinedOn: string;
}): Promise<Resident> {
  return withTransaction(async (tx) => {
    const { property, occupancy } = await loadRoomContext(input.roomId, tx);
    assertPlacement(property, occupancy, { genders: [input.tenant.gender], isCouple: false });
    return createResident({ ...input.tenant, coupleId: null }, input.roomId, input.joinedOn, tx);
  });
}

/** Registers two partners together in one room. Both get the same coupleId. */
export function registerCouple(input: {
  partners: [TenantDetails, TenantDetails];
  roomId: number;
  joinedOn: string;
}): Promise<Resident[]> {
  return withTransaction(async (tx) => {
    const { property, occupancy } = await loadRoomContext(input.roomId, tx);
    assertPlacement(property, occupancy, {
      genders: input.partners.map((p) => p.gender),
      isCouple: true,
    });
    const coupleId = randomUUID();
    const residents: Resident[] = [];
    for (const partner of input.partners) {
      residents.push(await createResident({ ...partner, coupleId }, input.roomId, input.joinedOn, tx));
    }
    return residents;
  });
}

/** Records that the tenant has told us they are leaving. */
export async function giveNotice(tenantId: string, noticeDate: string): Promise<Stay> {
  const stay = await stayRepository.findActiveByTenant(tenantId);
  if (!stay) throw new NotFoundError('Active stay for tenant', tenantId);
  if (stay.noticeGivenOn) {
    throw new ConflictError('NOTICE_ALREADY_GIVEN', `Notice was already given on ${stay.noticeGivenOn}`);
  }
  if (noticeDate < stay.joinedOn) {
    throw new RuleViolationError('NOTICE_BEFORE_JOINING', 'Notice cannot be dated before the join date');
  }
  const updated = await stayRepository.giveNotice(stay.id, noticeDate);
  if (!updated) {
    throw new ConflictError('NOTICE_ALREADY_GIVEN', 'Notice was already given');
  }
  return updated;
}

export type MoveOutResult = {
  stay: Stay;
  refund: DepositRefund;
  /** Set when a couple's other partner is still staying: the couple rate no longer fits them. */
  remainingPartner: Tenant | null;
};

/** Ends the tenant's stay and works out the deposit refund. */
export function moveOut(tenantId: string, leftOn: string): Promise<MoveOutResult> {
  return withTransaction(async (tx) => {
    const tenant = await tenantRepository.findById(tenantId, tx);
    if (!tenant) throw new NotFoundError('Tenant', tenantId);
    const stay = await stayRepository.findActiveByTenant(tenantId, tx);
    if (!stay) throw new NotFoundError('Active stay for tenant', tenantId);

    if (leftOn < stay.joinedOn) {
      throw new RuleViolationError('LEAVING_BEFORE_JOINING', 'Leaving date cannot be before the join date');
    }
    if (stay.noticeGivenOn && leftOn < stay.noticeGivenOn) {
      throw new RuleViolationError('LEAVING_BEFORE_NOTICE', 'Leaving date cannot be before the notice date');
    }

    const roommates = await tenantRepository.findRoommates(tenantId, tx);
    const remainingPartner = tenant.coupleId
      ? roommates.find((r) => r.coupleId === tenant.coupleId) ?? null
      : null;

    const ended = await stayRepository.moveOut(stay.id, leftOn, tx);
    if (!ended) throw new ConflictError('ALREADY_MOVED_OUT', 'This stay has already ended');

    const refund = await stayRepository.getDepositRefund(stay.id, tx);
    if (!refund) throw new Error(`Refund row missing for ended stay ${stay.id}`);
    return { stay: ended, refund, remainingPartner };
  });
}