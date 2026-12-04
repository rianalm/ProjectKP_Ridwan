import { PrismaClient } from '@prisma/client';
import { env } from './env';

// Singleton Prisma client — avoids connection pool exhaustion in dev (hot reload)
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: env.isDev() ? ['query', 'error', 'warn'] : ['error'],
  });

if (env.isDev()) {
  globalForPrisma.prisma = prisma;
}

export default prisma;
