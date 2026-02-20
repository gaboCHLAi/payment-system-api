import fp from "fastify-plugin";

/**
 * Global error handler plugin for Fastify.
 * Customizes responses based on error types, specifically handling State Machine violations.
 */
const errorHandlerPlugin = async (app) => {
  app.setErrorHandler((error, request, reply) => {
    // Handle specific Business Logic errors from the State Machine
    if (error.message && error.message.includes("Invalid transition")) {
      app.log.warn(`Validation Error: ${error.message}`);
      return reply.status(400).send({
        error: "Business Logic Error",
        message: error.message,
      });
    }

    // Default error handling for standard HTTP and Internal Server errors
    reply.status(error.statusCode || 500).send({
      error: error.name || "InternalServerError",
      message: error.message || "An unexpected error occurred",
    });
  });
};

export default fp(errorHandlerPlugin);
