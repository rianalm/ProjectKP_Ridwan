import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';
import { logger } from '../utils/logger';
import { sendError } from '../utils/response';

/**
 * Global error handling middleware.
 * Must be registered LAST in the Express middleware chain.
 *
 * Handles:
 *  - ZodError        → 400 Bad Request with field-level messages
 *  - Prisma errors   → mapped to appropriate HTTP codes
 *  - Generic errors  → 500 Internal Server Error
 */
export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
): Response {
  // Zod validation errors
  if (err instanceof ZodError) {
    const errors = err.errors.map(
      (e) => `${e.path.join('.')}: ${e.message}`,
    );
    return sendError(res, 'Validation failed', 400, errors);
  }

  // Prisma known request errors
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      // Unique constraint violation
      const field = (err.meta?.target as string[])?.join(', ') ?? 'field';
      return sendError(res, `${field} already exists`, 409);
    }
    if (err.code === 'P2025') {
      // Record not found
      return sendError(res, 'Record not found', 404);
    }
    logger.error({ prismaCode: err.code, meta: err.meta }, 'Prisma error');
    return sendError(res, 'Database error', 500);
  }

  // Generic Error
  if (err instanceof Error) {
    logger.error({ err, path: req.path, method: req.method }, err.message);

    // Don't expose internal details in production
    const message =
      process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message;

    return sendError(res, message, 500);
  }

  logger.error({ err }, 'Unknown error');
  return sendError(res, 'Internal server error', 500);
}
