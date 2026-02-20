import buildApp from "./app.js";
/**
 * Server entry point.
 * Initializes the application and starts the HTTP server.
 */
const start = async () => {
  try {
    // Build the Fastify instance with all plugins and routes
    const app = await buildApp();
    /**
     * Start listening for requests.
     * Setting host to '0.0.0.0' is essential for Docker compatibility.
     */
    await app.listen({ port: 3000, host: "0.0.0.0" });
    app.log.info("Server running on http://localhost:3000");
  } catch (err) {
    // Log startup errors and terminate the process with failure code
    console.error(err);
    process.exit(1);
  }
};

start();
