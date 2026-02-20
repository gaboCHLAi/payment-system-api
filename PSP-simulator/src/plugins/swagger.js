import fp from "fastify-plugin";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
/**
 * Fastify plugin to configure and serve OpenAPI (Swagger) documentation.
 */
export default fp(async (app) => {
  // Register Swagger core to generate the API schema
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
  // Register Swagger UI to provide a visual interface at the specified route
  await app.register(swaggerUi, {
    routePrefix: "/docs", // Access documentation at http://localhost:3000/docs
    uiConfig: { docExpansion: "list" }, // Keep sections collapsed by default for better readability
  });
});
