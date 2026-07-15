import { Request, Response, NextFunction } from 'express';
import { Role } from '@prisma/client';
import { AppError } from '../utils/asyncHandler';

/**
 * Restricts a route to one or more roles. Must run AFTER authMiddleware,
 * since it relies on req.user being populated.
 *
 * Usage:
 *   router.post('/hostels', authMiddleware, requireRole('SUPER_ADMIN'), createHostel);
 *   router.get('/reports', authMiddleware, requireRole('SUPER_ADMIN', 'WARDEN'), getReports);
 */
export function requireRole(...allowedRoles: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new AppError('Authentication required before role check.', 401);
    }

    if (!allowedRoles.includes(req.user.role)) {
      throw new AppError(
        `Access denied. Required role(s): ${allowedRoles.join(', ')}.`,
        403
      );
    }

    next();
  };
}