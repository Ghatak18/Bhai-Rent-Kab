"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.constraintName = exports.isCheckViolation = exports.isForeignKeyViolation = exports.isUniqueViolation = void 0;
const pg_1 = require("pg");
const hasCode = (err, code) => err instanceof pg_1.DatabaseError && err.code === code;
const isUniqueViolation = (err) => hasCode(err, '23505');
exports.isUniqueViolation = isUniqueViolation;
const isForeignKeyViolation = (err) => hasCode(err, '23503');
exports.isForeignKeyViolation = isForeignKeyViolation;
const isCheckViolation = (err) => hasCode(err, '23514');
exports.isCheckViolation = isCheckViolation;
/** For unique violations: which constraint was hit (e.g. 'tenants_email_key'). */
const constraintName = (err) => err instanceof pg_1.DatabaseError ? err.constraint : undefined;
exports.constraintName = constraintName;
