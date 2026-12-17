import { createBlackoutServer } from "./app.js";
import { loadServerConfig } from "./config.js";
import { createGracefulShutdownHandler } from "./shutdown.js";

const config = loadServerConfig();
const { gameServer } = createBlackoutServer({ config });

await gameServer.listen(config.port, config.host);
console.log(
  `Blackout Crew server (${config.nodeEnv}) listening on http://${config.host}:${config.port}`,
);

const shutdown = createGracefulShutdownHandler(gameServer);
process.on("SIGINT", () => {
  void shutdown("SIGINT");
});
process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});
