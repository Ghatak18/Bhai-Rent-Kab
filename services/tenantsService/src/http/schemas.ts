import { z } from 'zod';

// ---- building blocks
const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')
  .refine((s) => !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s, 'Not a real date');

export const uuidParam = z.string().uuid();
export const intParam = z.coerce.number().int().positive();

const person = z.object({
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  email: z.string().trim().toLowerCase().email().max(255), // lowercased: the unique index is case-sensitive
  phone: z.string().trim().regex(/^\+?[0-9\s-]{7,15}$/, 'Invalid phone number'),
  gender: z.enum(['MALE', 'FEMALE']),
});

// ---- request bodies
export const registerTenantBody = person.extend({
  roomId: intParam,
  joinedOn: isoDate,
});

export const registerCoupleBody = z.object({
  partners: z.tuple([person, person]),
  roomId: intParam,
  joinedOn: isoDate,
});

export const noticeBody = z.object({ date: isoDate });
export const moveOutBody = z.object({ leftOn: isoDate });

export const createRoomBody = z.object({
  roomNo: z.string().trim().min(1).max(10),
  capacity: z.number().int().min(1).max(20),
});
export const capacityBody = z.object({ capacity: z.number().int().min(1).max(20) });
export const rentBody = z.object({ monthlyRent: z.number().min(0).max(1_000_000) });

// ---- query strings
export const listQuery = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});