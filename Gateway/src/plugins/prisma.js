import fp from "fastify-plugin";
import { PrismaClient } from "@prisma/client";
/**
 * Fastify plugin to manage Prisma Client connection lifecycle.
 */
export default fp(async (fastify) => {
  const prisma = new PrismaClient();

  await prisma.$connect();

  /**
   * Decorate the Fastify instance to make Prisma accessible globally
   * via 'fastify.prisma' in routes and other plugins.
   */
  fastify.decorate("prisma", prisma);
  // Ensure the database connection is closed when the Fastify instance stops
  fastify.addHook("onClose", async (fastify) => {
    await fastify.prisma.$disconnect();
  });
});
