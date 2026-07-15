import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { AppError } from '../utils/asyncHandler';
import { env } from '../config/env';

// 404 handler — mount this AFTER all routes
export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

// Centralized error handler — mount this LAST, after notFoundHandler
export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  next: NextFunction
) {
  // Known application errors (thrown intentionally via AppError)
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      details: err.details,
    });
  }

  // Zod validation errors
  if (err instanceof ZodError) {
    return res.status(422).json({
      success: false,
      message: 'Validation failed',
      details: err.errors.map((e) => ({
        path: e.path.join('.'),
        message: e.message,
      })),
    });
  }

  // Prisma known request errors (e.g. unique constraint violation, FK violation)
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      return res.status(409).json({
        success: false,
        message: `Duplicate value for field(s): ${(err.meta?.target as string[])?.join(', ') ?? 'unknown'}`,
      });
    }
    if (err.code === 'P2003') {
      return res.status(409).json({
        success: false,
        message: 'Operation violates a foreign key relationship (related record still exists or is missing).',
      });
    }
    if (err.code === 'P2025') {
      return res.status(404).json({
        success: false,
        message: 'Record not found.',
      });
    }
  }

  // Fallback: unexpected error
  console.error('Unhandled error:', err);
  const message =
    err instanceof Error ? err.message : 'Internal server error';

  return res.status(500).json({
    success: false,
    message: env.isProduction ? 'Internal server error' : message,
    stack: env.isProduction || !(err instanceof Error) ? undefined : err.stack,
  });
}