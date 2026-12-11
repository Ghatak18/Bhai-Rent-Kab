/**
 * Application errors thrown by the domain layer and the HTTP layer.
 * The error handler in app.ts turns any AppError into a JSON response
 * using statusCode + code + message (+ details); everything else becomes a 500.
 */
export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown
  ) {
    super(message);
    this.name = new.target.name;
  }
}

/** The request body, params or query are malformed. */
export class ValidationError extends AppError {
  constructor(details: { path: string; message: string }[]) {
    super(400, 'VALIDATION_ERROR', 'Request validation failed', details);
  }
}

export class NotFoundError extends AppError {
  constructor(entity: string, id: string | number) {
    super(404, 'NOT_FOUND', `${entity} ${id} not found`);
  }
}

/** The request is valid but clashes with existing data (duplicate email, notice already given). */
export class ConflictError extends AppError {
  constructor(code: string, message: string) {
    super(409, code, message);
  }
}

/** The request is valid but breaks a business rule (room full, wrong gender, ...). */
export class RuleViolationError extends AppError {
  constructor(code: string, message: string) {
    super(422, code, message);
  }
}