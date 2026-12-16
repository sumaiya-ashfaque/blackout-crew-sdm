import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const hasServer = existsSync(resolve(root, "server", "package.json"));
const hasClient = existsSync(resolve(root, "client", "package.json"));

if (!hasServer && !hasClient) {
  console.log("Blackout Crew workspaces (server/, client/) are not scaffolded yet.");
  process.exit(0);
}

function spawnNpm(args) {
  if (process.platform === "win32") {
    return spawn("cmd.exe", ["/c", "npm", ...args], { stdio: "inherit" });
  }
  return spawn("npm", args, { stdio: "inherit" });
}

const children = [];

if (hasServer) {
  children.push(spawnNpm(["--workspace=@blackout-crew/server", "run", "dev"]));
}

if (hasClient) {
  children.push(spawnNpm(["--workspace=@blackout-crew/client", "run", "dev"]));
}

const shutdown = () => {
  for (const child of children) {
    if (!child.killed) child.kill();
  }
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
