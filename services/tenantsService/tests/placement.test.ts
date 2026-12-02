import { describe, expect, it } from 'vitest';
import type { PlacementRequest } from '../src/domain/Placement.ts';
import  { checkPlacement} from '../src/domain/Placement.ts';
import type { Property, PropertyKind, RoomOccupancy } from '../src/models/types.ts';

const property = (kind: PropertyKind, coupleRoomRent: number | null = null): Property => ({
  id: 1,
  name: `${kind} PG`,
  kind,
  coupleRoomRent,
});

const room = (over: Partial<RoomOccupancy> = {}): RoomOccupancy => ({
  id: 1, propertyId: 1, roomNo: '101', capacity: 3,
  occupants: 0, freeBeds: 3, hasMale: false, hasFemale: false, hasCouple: false,
  ...over,
});

const man: PlacementRequest = { genders: ['MALE'], isCouple: false };
const woman: PlacementRequest = { genders: ['FEMALE'], isCouple: false };
const couple: PlacementRequest = { genders: ['MALE', 'FEMALE'], isCouple: true };

const BOYS = property('BOYS');
const GIRLS = property('GIRLS');
const COLIV = property('COLIVING', 15000);

describe('checkPlacement', () => {
  it.each([
    ['man into empty boys room', BOYS, room(), man, 'OK'],
    ['woman into boys PG', BOYS, room(), woman, 'PROPERTY_GENDER_MISMATCH'],
    ['man into girls PG', GIRLS, room(), man, 'PROPERTY_GENDER_MISMATCH'],
    ['woman into empty girls room', GIRLS, room(), woman, 'OK'],
    ['man into empty coliv room', COLIV, room(), man, 'OK'],
    ['man into coliv room with a woman', COLIV, room({ occupants: 1, freeBeds: 2, hasFemale: true }), man, 'ROOM_GENDER_MISMATCH'],
    ['woman into coliv room with a man', COLIV, room({ occupants: 1, freeBeds: 2, hasMale: true }), woman, 'ROOM_GENDER_MISMATCH'],
    ['woman into coliv room with a woman', COLIV, room({ occupants: 1, freeBeds: 2, hasFemale: true }), woman, 'OK'],
    ['man into coliv room with a couple', COLIV, room({ occupants: 2, freeBeds: 1, hasMale: true, hasFemale: true, hasCouple: true }), man, 'ROOM_HAS_COUPLE'],
    ['anyone into a full room', COLIV, room({ occupants: 3, freeBeds: 0, hasFemale: true }), woman, 'ROOM_FULL'],
    ['woman into a full 1-sharing room', COLIV, room({ capacity: 1, occupants: 1, freeBeds: 0, hasMale: true }), woman, 'ROOM_FULL'],
    ['couple into boys PG', BOYS, room({ capacity: 2, freeBeds: 2 }), couple, 'COUPLES_NOT_ALLOWED'],
    ['couple into girls PG', GIRLS, room({ capacity: 2, freeBeds: 2 }), couple, 'COUPLES_NOT_ALLOWED'],
    ['couple into empty coliv double room', COLIV, room({ capacity: 2, freeBeds: 2 }), couple, 'OK'],
    ['couple into coliv triple room', COLIV, room({ capacity: 3, freeBeds: 3 }), couple, 'COUPLE_NEEDS_DOUBLE_ROOM'],
    ['couple into double room with one bed taken', COLIV, room({ capacity: 2, occupants: 1, freeBeds: 1, hasMale: true }), couple, 'ROOM_FULL'],
  ])('%s -> %s', (_name, prop, occupancy, request, expected) => {
    const result = checkPlacement(prop, occupancy, request);
    if (expected === 'OK') {
      expect(result).toEqual({ ok: true });
    } else {
      expect(result).toMatchObject({ ok: false, code: expected });
    }
  });

  it('checks property rules before room rules', () => {
    // a woman asking for a full boys room should hear "wrong property", not "room full"
    const full = room({ occupants: 3, freeBeds: 0, hasMale: true });
    expect(checkPlacement(BOYS, full, woman)).toMatchObject({ code: 'PROPERTY_GENDER_MISMATCH' });
  });
});