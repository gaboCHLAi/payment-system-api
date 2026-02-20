import fp from "fastify-plugin";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
/**
 * Fastify plugin to generate and serve OpenApi (Swagger) documentation.
 */
export default fp(async (app) => {
  // Register Swagger core to generate the schema
  await app.register(swagger, {
    openapi: {
      info: {
        title: "Payment Integration API",
        description:
          "Node.js Developer Test Task - Payment Gateway Integration",
        version: "1.0.0",
      },
      servers: [{ url: "http://localhost:3000" }],
    },
  });
  // Register Swagger UI to visualize the documentation at /docs
  await app.register(swaggerUi, {
    routePrefix: "/docs",
    uiConfig: { docExpansion: "list" },
  });
});
