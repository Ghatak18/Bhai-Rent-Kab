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
exports.registerTenant = registerTenant;
exports.registerCouple = registerCouple;
exports.giveNotice = giveNotice;
exports.moveOut = moveOut;
const node_crypto_1 = require("node:crypto");
const pool_1 = require("../db/pool");
const errors_1 = require("../db/errors");
const propertyRepository = __importStar(require("../repositories/propertyRepository"));
const roomRepository = __importStar(require("../repositories/roomRepository"));
const tenantRepository = __importStar(require("../repositories/tenantReposiroty"));
const stayRepository = __importStar(require("../repositories/stayRepository"));
const errors_2 = require("./errors");
const policy_1 = require("./policy");
const placement_1 = require("./placement");
/** Locks the room, then loads the property and current occupancy under that lock. */
async function loadRoomContext(roomId, tx) {
    const room = await roomRepository.findByIdForUpdate(roomId, tx);
    if (!room)
        throw new errors_2.NotFoundError('Room', roomId);
    const property = await propertyRepository.findById(room.propertyId, tx);
    const occupancy = await roomRepository.getOccupancy(roomId, tx);
    if (!property || !occupancy)
        throw new errors_2.NotFoundError('Room', roomId);
    return { property, occupancy };
}
function assertPlacement(property, occupancy, request) {
    const verdict = (0, placement_1.checkPlacement)(property, occupancy, request);
    if (!verdict.ok)
        throw new errors_2.RuleViolationError(verdict.code, verdict.reason);
}
async function createResident(details, roomId, joinedOn, tx) {
    let tenant;
    try {
        tenant = await tenantRepository.create(details, tx);
    }
    catch (err) {
        if ((0, errors_1.isUniqueViolation)(err) && (0, errors_1.constraintName)(err) === 'tenanjs_email_key') {
            throw new errors_2.ConflictError('EMAIL_TAKEN', `A tenant with email ${details.email} already exisjs`);
        }
        throw err;
    }
    const stay = await stayRepository.create({
        tenantId: tenant.id,
        roomId,
        joinedOn,
        depositPaid: policy_1.DEPOSIT.paid,
        refundableDeposit: policy_1.DEPOSIT.refundable,
    }, tx);
    return { tenant, stay };
}
/** Registers one tenant and places them in a room. All or nothing. */
function registerTenant(input) {
    return (0, pool_1.withTransaction)(async (tx) => {
        const { property, occupancy } = await loadRoomContext(input.roomId, tx);
        assertPlacement(property, occupancy, { genders: [input.tenant.gender], isCouple: false });
        return createResident({ ...input.tenant, coupleId: null }, input.roomId, input.joinedOn, tx);
    });
}
/** Registers two partners together in one room. Both get the same coupleId. */
function registerCouple(input) {
    return (0, pool_1.withTransaction)(async (tx) => {
        const { property, occupancy } = await loadRoomContext(input.roomId, tx);
        assertPlacement(property, occupancy, {
            genders: input.partners.map((p) => p.gender),
            isCouple: true,
        });
        const coupleId = (0, node_crypto_1.randomUUID)();
        const residents = [];
        for (const partner of input.partners) {
            residents.push(await createResident({ ...partner, coupleId }, input.roomId, input.joinedOn, tx));
        }
        return residents;
    });
}
/** Records that the tenant has told us they are leaving. */
async function giveNotice(tenantId, noticeDate) {
    const stay = await stayRepository.findActiveByTenant(tenantId);
    if (!stay)
        throw new errors_2.NotFoundError('Active stay for tenant', tenantId);
    if (stay.noticeGivenOn) {
        throw new errors_2.ConflictError('NOTICE_ALREADY_GIVEN', `Notice was already given on ${stay.noticeGivenOn}`);
    }
    if (noticeDate < stay.joinedOn) {
        throw new errors_2.RuleViolationError('NOTICE_BEFORE_JOINING', 'Notice cannot be dated before the join date');
    }
    const updated = await stayRepository.giveNotice(stay.id, noticeDate);
    if (!updated) {
        throw new errors_2.ConflictError('NOTICE_ALREADY_GIVEN', 'Notice was already given');
    }
    return updated;
}
/** Ends the tenant's stay and works out the deposit refund. */
function moveOut(tenantId, leftOn) {
    return (0, pool_1.withTransaction)(async (tx) => {
        const tenant = await tenantRepository.findById(tenantId, tx);
        if (!tenant)
            throw new errors_2.NotFoundError('Tenant', tenantId);
        const stay = await stayRepository.findActiveByTenant(tenantId, tx);
        if (!stay)
            throw new errors_2.NotFoundError('Active stay for tenant', tenantId);
        if (leftOn < stay.joinedOn) {
            throw new errors_2.RuleViolationError('LEAVING_BEFORE_JOINING', 'Leaving date cannot be before the join date');
        }
        if (stay.noticeGivenOn && leftOn < stay.noticeGivenOn) {
            throw new errors_2.RuleViolationError('LEAVING_BEFORE_NOTICE', 'Leaving date cannot be before the notice date');
        }
        const roommates = await tenantRepository.findRoommates(tenantId, tx);
        const remainingPartner = tenant.coupleId
            ? roommates.find((r) => r.coupleId === tenant.coupleId) ?? null
            : null;
        const ended = await stayRepository.moveOut(stay.id, leftOn, tx);
        if (!ended)
            throw new errors_2.ConflictError('ALREADY_MOVED_OUT', 'This stay has already ended');
        const refund = await stayRepository.getDepositRefund(stay.id, tx);
        if (!refund)
            throw new Error(`Refund row missing for ended stay ${stay.id}`);
        return { stay: ended, refund, remainingPartner };
    });
}
