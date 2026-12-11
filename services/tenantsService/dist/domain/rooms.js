"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.createRoom = createRoom;
exports.changeRoomCapacity = changeRoomCapacity;
exports.setRentPlan = setRentPlan;
const pool_1 = require("../db/pool");
const errors_1 = require("../db/errors");
const propertyRepository = __importStar(require("../repositories/propertyRepository"));
const roomRepository = __importStar(require("../repositories/roomRepository"));
const errors_2 = require("./errors");
async function createRoom(input) {
    const property = await propertyRepository.findById(input.propertyId);
    if (!property)
        throw new errors_2.NotFoundError('Property', input.propertyId);
    try {
        return await roomRepository.create(input);
    }
    catch (err) {
        if ((0, errors_1.isUniqueViolation)(err)) {
            throw new errors_2.ConflictError('ROOM_EXISTS', `${property.name} already has a room ${input.roomNo}`);
        }
        if ((0, errors_1.isForeignKeyViolation)(err)) {
            throw new errors_2.RuleViolationError('NO_RENT_PLAN', `${property.name} has no rent plan for ${input.capacity}-sharing. Set one first.`);
        }
        throw err;
    }
}
/**
 * Changing capacity changes the rent of everyone in the room (rent follows capacity),
 * so it is refused when it would squeeze out current occupants or break a couple's room.
 */
function changeRoomCapacity(roomId, capacity) {
    return (0, pool_1.withTransaction)(async (tx) => {
        const room = await roomRepository.findByIdForUpdate(roomId, tx);
        if (!room)
            throw new errors_2.NotFoundError('Room', roomId);
        const occupancy = await roomRepository.getOccupancy(roomId, tx);
        if (!occupancy)
            throw new errors_2.NotFoundError('Room', roomId);
        if (capacity < occupancy.occupants) {
            throw new errors_2.RuleViolationError('CAPACITY_BELOW_OCCUPANTS', `Room ${room.roomNo} has ${occupancy.occupants} occupant(s), capacity cannot drop to ${capacity}`);
        }
        if (occupancy.hasCouple && capacity !== 2) {
            throw new errors_2.RuleViolationError('COUPLE_ROOM_MUST_STAY_DOUBLE', 'A room with a couple must stay 2-sharing');
        }
        try {
            const updated = await roomRepository.updateCapacity(roomId, capacity, tx);
            if (!updated)
                throw new errors_2.NotFoundError('Room', roomId);
            return updated;
        }
        catch (err) {
            if ((0, errors_1.isForeignKeyViolation)(err)) {
                throw new errors_2.RuleViolationError('NO_RENT_PLAN', `No rent plan for ${capacity}-sharing at this property. Set one first.`);
            }
            throw err;
        }
    });
}
/** Sets the per-person rent for a sharing type. Rent changes apply to everyone on that plan. */
async function setRentPlan(propertyId, sharing, monthlyRent) {
    const property = await propertyRepository.findById(propertyId);
    if (!property)
        throw new errors_2.NotFoundError('Property', propertyId);
    return propertyRepository.upsertRentPlan(propertyId, sharing, monthlyRent);
}
