"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listQuery = exports.rentBody = exports.capacityBody = exports.createRoomBody = exports.moveOutBody = exports.noticeBody = exports.registerCoupleBody = exports.registerTenantBody = exports.intParam = exports.uuidParam = void 0;
const zod_1 = require("zod");
// ---- building blocks
const isoDate = zod_1.z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')
    .refine((s) => !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s, 'Not a real date');
exports.uuidParam = zod_1.z.string().uuid();
exports.intParam = zod_1.z.coerce.number().int().positive();
const person = zod_1.z.object({
    firstName: zod_1.z.string().trim().min(1).max(100),
    lastName: zod_1.z.string().trim().min(1).max(100),
    email: zod_1.z.string().trim().toLowerCase().email().max(255), // lowercased: the unique index is case-sensitive
    phone: zod_1.z.string().trim().regex(/^\+?[0-9\s-]{7,15}$/, 'Invalid phone number'),
    gender: zod_1.z.enum(['MALE', 'FEMALE']),
});
// ---- request bodies
exports.registerTenantBody = person.extend({
    roomId: exports.intParam,
    joinedOn: isoDate,
});
exports.registerCoupleBody = zod_1.z.object({
    partners: zod_1.z.tuple([person, person]),
    roomId: exports.intParam,
    joinedOn: isoDate,
});
exports.noticeBody = zod_1.z.object({ date: isoDate });
exports.moveOutBody = zod_1.z.object({ leftOn: isoDate });
exports.createRoomBody = zod_1.z.object({
    roomNo: zod_1.z.string().trim().min(1).max(10),
    capacity: zod_1.z.number().int().min(1).max(20),
});
exports.capacityBody = zod_1.z.object({ capacity: zod_1.z.number().int().min(1).max(20) });
exports.rentBody = zod_1.z.object({ monthlyRent: zod_1.z.number().min(0).max(1_000_000) });
// ---- query strings
exports.listQuery = zod_1.z.object({
    limit: zod_1.z.coerce.number().int().min(1).max(200).default(50),
    offset: zod_1.z.coerce.number().int().min(0).default(0),
});
