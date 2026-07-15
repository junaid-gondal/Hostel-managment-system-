import { Request, Response, NextFunction } from 'express';
import { verifyToken, JwtPayload } from '../utils/jwt';
import { AppError } from '../utils/asyncHandler';

// Extend Express's Request type so `req.user` is typed everywhere downstream
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

/**
 * Verifies the JWT sent as `Authorization: Bearer <token>`.
 * On success, attaches the decoded payload to req.user.
 * Mount this on any route/router that requires a logged-in user.
 */
export function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    throw new AppError('Authentication token missing or malformed.', 401);
  }

  const token = header.split(' ')[1];

  try {
    const payload = verifyToken(token);
    req.user = payload;
    next();
  } catch (err) {
    throw new AppError('Invalid or expired authentication token.', 401);
  }
}