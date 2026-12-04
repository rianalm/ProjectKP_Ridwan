import { Response } from 'express';

/**
 * Standardised API response helpers.
 * All endpoints use these to ensure consistent shape:
 * { success, data, message, [errors] }
 */

export function sendSuccess<T>(
  res: Response,
  data: T,
  message = 'OK',
  statusCode = 200,
): Response {
  return res.status(statusCode).json({
    success: true,
    data,
    message,
  });
}

export function sendCreated<T>(res: Response, data: T, message = 'Created'): Response {
  return sendSuccess(res, data, message, 201);
}

export function sendError(
  res: Response,
  message: string,
  statusCode = 500,
  errors?: string[],
): Response {
  return res.status(statusCode).json({
    success: false,
    data: null,
    message,
    ...(errors && { errors }),
  });
}

export function sendNotFound(res: Response, message = 'Resource not found'): Response {
  return sendError(res, message, 404);
}

export function sendUnauthorized(res: Response, message = 'Unauthorized'): Response {
  return sendError(res, message, 401);
}

export function sendForbidden(res: Response, message = 'Forbidden'): Response {
  return sendError(res, message, 403);
}

export function sendBadRequest(res: Response, message: string, errors?: string[]): Response {
  return sendError(res, message, 400, errors);
}

export function sendPaginated<T>(
  res: Response,
  data: T[],
  total: number,
  page: number,
  limit: number,
  message = 'OK',
): Response {
  return res.status(200).json({
    success: true,
    data,
    message,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  });
}
