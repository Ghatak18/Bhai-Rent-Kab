import type { Gender, Property, RoomOccupancy } from '../models/types.ts';

/** Who is being placed: one tenant, or both partners of a couple together. */
export type PlacementRequest = {
  genders: Gender[];
  isCouple: boolean;
};

export type PlacementResult =
  | { ok: true }
  | { ok: false; code: string; reason: string };

const ok: PlacementResult = { ok: true };
const fail = (code: string, reason: string): PlacementResult => ({ ok: false, code, reason });

/**
 * Pure function: no database, no side effects. Takes the room's current
 * occupancy and decides whether the request can be placed there.
 */
export function checkPlacement(
  property: Property,
  room: RoomOccupancy,
  request: PlacementRequest
): PlacementResult {
  const { genders, isCouple } = request;

  // Rules that depend on the property
  if (isCouple) {
    if (property.coupleRoomRent === null) {
      return fail('COUPLES_NOT_ALLOWED', `${property.name} does not accept couples`);
    }
  } else {
    if (property.kind === 'BOYS' && genders.some((g) => g !== 'MALE')) {
      return fail('PROPERTY_GENDER_MISMATCH', `${property.name} is for men only`);
    }
    if (property.kind === 'GIRLS' && genders.some((g) => g !== 'FEMALE')) {
      return fail('PROPERTY_GENDER_MISMATCH', `${property.name} is for women only`);
    }
  }

  // Rules that depend on the room
  if (room.freeBeds < genders.length) {
    return fail('ROOM_FULL', `Room ${room.roomNo} has ${room.freeBeds} free bed(s)`);
  }

  if (isCouple) {
    if (room.capacity !== 2) {
      return fail('COUPLE_NEEDS_DOUBLE_ROOM', `Couples need a 2-sharing room, room ${room.roomNo} is ${room.capacity}-sharing`);
    }
    if (room.occupants > 0) {
      return fail('COUPLE_NEEDS_EMPTY_ROOM', `Room ${room.roomNo} is already occupied`);
    }
    return ok;
  }

  if (room.hasCouple) {
    return fail('ROOM_HAS_COUPLE', `Room ${room.roomNo} is occupied by a couple`);
  }
  const gender = genders[0];
  if (gender === 'MALE' && room.hasFemale) {
    return fail('ROOM_GENDER_MISMATCH', `Room ${room.roomNo} is occupied by women`);
  }
  if (gender === 'FEMALE' && room.hasMale) {
    return fail('ROOM_GENDER_MISMATCH', `Room ${room.roomNo} is occupied by men`);
  }
  return ok;
}