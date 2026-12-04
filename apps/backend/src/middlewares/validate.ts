import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { sendError } from '../utils/response';

type ValidationTarget = 'body' | 'query' | 'params';

/**
 * Middleware factory for Zod schema validation.
 * Validates req[target] and replaces it with the parsed (typed) result.
 *
 * Usage:
 *   router.post('/', validate(CreateOrderSchema), controller.create)
 *   router.get('/', validate(QuerySchema, 'query'), controller.list)
 */
export function validate(schema: ZodSchema, target: ValidationTarget = 'body') {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const parsed = schema.parse(req[target]);
      // Replace with parsed & coerced values
      (req as Record<string, unknown>)[target] = parsed;
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        const errors = err.errors.map((e) => `${e.path.join('.')}: ${e.message}`);
        sendError(res, 'Validation failed', 400, errors);
      } else {
        next(err);
      }
    }
  };
}
