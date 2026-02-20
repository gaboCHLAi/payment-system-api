import Fastify from "fastify";
import swaggerPlugin from "./plugins/swagger.js";
import errorHandlerPlugin from "./plugins/error-handler.js";
import transactionRoutes from "./routes/transactions.routes.js";
import webhooksRoutes from "./routes/webhooks.routes.js";
import { createTransactionRepository } from "./repositories/transaction.repository.js";
import prismaPlugin from "./plugins/prisma.js";
/**
 * Application factory function.
 * Initializes Fastify, registers global plugins, and attaches routes.
 * @returns {Promise<import('fastify').FastifyInstance>}
 */

export default async function buildApp() {
  // Initialize Fastify with built-in logging enabled
  const app = Fastify({
    logger: true,
    ajv: {
      customOptions: {
        strict: false,
      },
    },
  });

  await app.register(prismaPlugin);
  app.decorate("transactionRepo", createTransactionRepository(app.prisma));

  // 1. Global Plugin Registration
  // Important: Register Swagger before routes to ensure documentation is correctly generated
  await app.register(swaggerPlugin);
  await app.register(errorHandlerPlugin);

  // 2. Route Registration
  // Mounting business logic endpoints
  app.register(transactionRoutes);
  app.register(webhooksRoutes);

  return app;
}
