import buildApp from "./app.js";
/**
 * PSP Simulator Entry Point.
 * Starts the mock service on port 4000.
 */
const start = async () => {
  try {
    const app = await buildApp();
    /**
     * Listen on port 4000.
     * Host '0.0.0.0' allows communication between Docker containers.
     */
    await app.listen({ port: 4000, host: "0.0.0.0" });
    app.log.info("Server running on http://localhost:4000");
  } catch (err) {
    // Log failure and exit if the simulator fails to start
    console.error(err);
    process.exit(1);
  }
};

start();