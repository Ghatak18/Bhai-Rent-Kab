"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RuleViolationError = exports.ConflictError = exports.NotFoundError = exports.ValidationError = exports.AppError = void 0;
/**
 * Application errors thrown by the domain layer and the HTTP layer.
 * The error handler in app.ts turns any AppError into a JSON response
 * using statusCode + code + message (+ details); everything else becomes a 500.
 */
class AppError extends Error {
    statusCode;
    code;
    details;
    constructor(statusCode, code, message, details) {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
        this.details = details;
        this.name = new.target.name;
    }
}
exports.AppError = AppError;
/** The request body, params or query are malformed. */
class ValidationError extends AppError {
    constructor(details) {
        super(400, 'VALIDATION_ERROR', 'Request validation failed', details);
    }
}
exports.ValidationError = ValidationError;
class NotFoundError extends AppError {
    constructor(entity, id) {
        super(404, 'NOT_FOUND', `${entity} ${id} not found`);
    }
}
exports.NotFoundError = NotFoundError;
/** The request is valid but clashes with existing data (duplicate email, notice already given). */
class ConflictError extends AppError {
    constructor(code, message) {
        super(409, code, message);
    }
}
exports.ConflictError = ConflictError;
/** The request is valid but breaks a business rule (room full, wrong gender, ...). */
class RuleViolationError extends AppError {
    constructor(code, message) {
        super(422, code, message);
    }
}
exports.RuleViolationError = RuleViolationError;
