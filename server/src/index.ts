import { createBlackoutServer } from "./app.js";

const rawPort = process.env.PORT ?? "3000";
const port = Number(rawPort);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

const host = process.env.HOST ?? "0.0.0.0";
const { gameServer } = createBlackoutServer();

await gameServer.listen(port, host);
console.log(`Blackout Crew server listening on http://${host}:${port}`);

const shutdown = async () => {
  await gameServer.gracefullyShutdown(false);
  process.exit(0);
};

process.on("SIGINT", () => {
  void shutdown();
});
process.on("SIGTERM", () => {
  void shutdown();
});
