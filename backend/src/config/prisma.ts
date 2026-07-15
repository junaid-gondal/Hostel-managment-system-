import { PrismaClient } from '@prisma/client';
import { env } from './env';

// Prevent multiple PrismaClient instances during dev (ts-node-dev/nodemon hot reloads)
declare global {
  // eslint-disable-next-line no-var
  var __prisma__: PrismaClient | undefined;
}

export const prisma =
  global.__prisma__ ??
  new PrismaClient({
    log: env.isProduction ? ['error', 'warn'] : ['query', 'error', 'warn'],
  });

if (!env.isProduction) {
  global.__prisma__ = prisma;
}