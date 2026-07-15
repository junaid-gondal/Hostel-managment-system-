import { Request, Response, NextFunction } from 'express';
import { AnyZodObject, ZodError } from 'zod';

/**
 * Validates req.body / req.query / req.params against a Zod schema.
 * On success, replaces the validated section with the parsed (typed,
 * defaulted, coerced) data. On failure, throws ZodError which
 * error.middleware.ts turns into a 422 response.
 *
 * Usage:
 *   router.post(
 *     '/rooms',
 *     validate(createRoomSchema), // schema shaped as { body: z.object({...}) }
 *     createRoom
 *   );
 */
interface ValidationSchemas {
  body?: AnyZodObject;
  query?: AnyZodObject;
  params?: AnyZodObject;
}

export function validate(schemas: ValidationSchemas) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      if (schemas.body) {
        req.body = schemas.body.parse(req.body);
      }
      if (schemas.query) {
        req.query = schemas.query.parse(req.query) as any;
      }
      if (schemas.params) {
        req.params = schemas.params.parse(req.params) as any;
      }
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        next(err); // forwarded to centralized error handler
      } else {
        next(err);
      }
    }
  };
}