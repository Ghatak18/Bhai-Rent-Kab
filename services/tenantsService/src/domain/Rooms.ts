import { withTransaction } from '../db/pool.ts';
import { isForeignKeyViolation, isUniqueViolation } from '../db/Errors.ts';
import * as propertyRepository from '../repositories/PropertyRepository.ts';
import * as roomRepository from '../repositories/RoomRepository.ts';
import type { RentPlan, Room } from '../models/types.ts';
import { ConflictError, NotFoundError, RuleViolationError } from './Errors.ts';

export async function createRoom(input: {
  propertyId: number;
  roomNo: string;
  capacity: number;
}): Promise<Room> {
  const property = await propertyRepository.findById(input.propertyId);
  if (!property) throw new NotFoundError('Property', input.propertyId);
  try {
    return await roomRepository.create(input);
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new ConflictError('ROOM_EXISTS', `${property.name} already has a room ${input.roomNo}`);
    }
    if (isForeignKeyViolation(err)) {
      throw new RuleViolationError(
        'NO_RENT_PLAN',
        `${property.name} has no rent plan for ${input.capacity}-sharing. Set one first.`
      );
    }
    throw err;
  }
}

/**
 * Changing capacity changes the rent of everyone in the room (rent follows capacity),
 * so it is refused when it would squeeze out current occupants or break a couple's room.
 */
export function changeRoomCapacity(roomId: number, capacity: number): Promise<Room> {
  return withTransaction(async (tx) => {
    const room = await roomRepository.findByIdForUpdate(roomId, tx);
    if (!room) throw new NotFoundError('Room', roomId);
    const occupancy = await roomRepository.getOccupancy(roomId, tx);
    if (!occupancy) throw new NotFoundError('Room', roomId);

    if (capacity < occupancy.occupants) {
      throw new RuleViolationError(
        'CAPACITY_BELOW_OCCUPANTS',
        `Room ${room.roomNo} has ${occupancy.occupants} occupant(s), capacity cannot drop to ${capacity}`
      );
    }
    if (occupancy.hasCouple && capacity !== 2) {
      throw new RuleViolationError('COUPLE_ROOM_MUST_STAY_DOUBLE', 'A room with a couple must stay 2-sharing');
    }
    try {
      const updated = await roomRepository.updateCapacity(roomId, capacity, tx);
      if (!updated) throw new NotFoundError('Room', roomId);
      return updated;
    } catch (err) {
      if (isForeignKeyViolation(err)) {
        throw new RuleViolationError('NO_RENT_PLAN', `No rent plan for ${capacity}-sharing at this property. Set one first.`);
      }
      throw err;
    }
  });
}

/** Sets the per-person rent for a sharing type. Rent changes apply to everyone on that plan. */
export async function setRentPlan(propertyId: number, sharing: number, monthlyRent: number): Promise<RentPlan> {
  const property = await propertyRepository.findById(propertyId);
  if (!property) throw new NotFoundError('Property', propertyId);
  return propertyRepository.upsertRentPlan(propertyId, sharing, monthlyRent);
}