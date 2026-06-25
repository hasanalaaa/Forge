import { PrismaClient } from "@prisma/client";

/**
 * Prisma Client Singleton
 *
 * Next.js hot-module replacement (HMR) re-evaluates modules on every save,
 * which would normally create a new PrismaClient (and a new database
 * connection pool) each time. This module caches the client on `globalThis`
 * in development so only a single instance exists across reloads.
 *
 * In production the module-level `prisma` constant is sufficient because
 * the module is evaluated exactly once.
 */

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient(): PrismaClient {
  return new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
  });
}

export const prisma: PrismaClient =
  globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export default prisma;
