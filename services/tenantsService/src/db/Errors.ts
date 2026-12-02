import { DatabaseError } from 'pg';

const hasCode = (err: unknown, code: string): boolean =>
  err instanceof DatabaseError && err.code === code;

export const isUniqueViolation = (err: unknown) => hasCode(err, '23505');
export const isForeignKeyViolation = (err: unknown) => hasCode(err, '23503');
export const isCheckViolation = (err: unknown) => hasCode(err, '23514');

/** For unique violations: which constraint was hit (e.g. 'tenants_email_key'). */
export const constraintName = (err: unknown): string | undefined =>
  err instanceof DatabaseError ? err.constraint : undefined;