/**
 * Custom Error Classes
 * Domain-specific errors for better error handling and debugging
 * Based on plan.md and research.md error handling strategy
 */

/**
 * Base error class for application errors
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;

  constructor(message: string, statusCode: number = 500) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Validation error (400 Bad Request)
 * Thrown when input data fails validation rules
 */
export class ValidationError extends AppError {
  public readonly errors: string[];

  constructor(message: string, errors: string[] = []) {
    super(message, 400);
    this.errors = errors;
  }
}

/**
 * Not found error (404 Not Found)
 * Thrown when requested resource doesn't exist
 */
export class NotFoundError extends AppError {
  public readonly resource: string;
  public readonly id: string;

  constructor(resource: string = 'Resource', id: string = '') {
    const message = id ? `${resource} with id '${id}' not found` : `${resource} not found`;
    super(message, 404);
    this.resource = resource;
    this.id = id;
  }
}

/**
 * Conflict error (409 Conflict)
 * Thrown when optimistic locking detects concurrent modification
 */
export class ConflictError extends AppError {
  constructor(message: string = 'Resource has been modified by another process') {
    super(message, 409);
  }
}

/**
 * Database error (500 Internal Server Error)
 * Thrown when database operations fail
 */
export class DatabaseError extends AppError {
  public readonly originalError: Error | null;

  constructor(message: string, originalError: Error | null = null) {
    super(`Database error: ${message}`, 500);
    this.originalError = originalError;
  }
}

/**
 * Timeout error (504 Gateway Timeout)
 * Thrown when operations exceed time limits
 */
export class TimeoutError extends AppError {
  public readonly operation: string;
  public readonly timeout: number;

  constructor(operation: string = 'Operation', timeout: number = 0) {
    super(`${operation} timed out after ${timeout}ms`, 504);
    this.operation = operation;
    this.timeout = timeout;
  }
}

/**
 * AI service error (503 Service Unavailable)
 * Thrown when AI service requests fail
 */
export class AIServiceError extends AppError {
  public readonly originalError: Error | null;
  public readonly retryable: boolean;

  constructor(message: string, originalError: Error | null = null, retryable: boolean = true) {
    super(`AI service error: ${message}`, 503);
    this.originalError = originalError;
    this.retryable = retryable;
  }
}

/**
 * Check if error is an operational error (expected/handleable)
 */
export function isOperationalError(error: Error): boolean {
  if (error instanceof AppError) {
    return error.isOperational;
  }
  return false;
}

/**
 * Format error for logging
 */
export function formatError(error: AppError): Record<string, unknown> {
  const baseError: Record<string, unknown> = {
    name: error.name,
    message: error.message,
    statusCode: error.statusCode || 500,
    stack: process.env['NODE_ENV'] === 'development' ? error.stack : undefined,
  };
  
  if ('errors' in error && Array.isArray(error.errors)) {
    baseError['errors'] = error.errors;
  }
  
  if ('originalError' in error && error.originalError instanceof Error) {
    baseError['originalError'] = {
      name: error.originalError.name,
      message: error.originalError.message,
    };
  }
  
  return baseError;
}
