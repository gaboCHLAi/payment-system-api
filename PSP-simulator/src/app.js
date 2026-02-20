import Fastify from "fastify";
import pspRoutes from "./routes/psp.routes.js";
import swaggerPlugin from "./plugins/swagger.js";
/**
 * Simulator Application Factory.
 * Initializes the mock PSP server to handle transaction requests.
 */
export default async function buildApp() {
  // Initialize Fastify with logging to track incoming simulated requests
  const app = Fastify({ logger: true });
  // Register Swagger for API visualization (useful for manual testing via /docs)
  await app.register(swaggerPlugin);
  // Register simulated PSP endpoints
  app.register(pspRoutes);

  return app;
}
