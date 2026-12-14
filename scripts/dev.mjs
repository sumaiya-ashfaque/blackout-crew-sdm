import { existsSync } from "node:fs";
import { spawn } from "node:child_process";
import { resolve } from "node:path";

const root = process.cwd();
const hasServer = existsSync(resolve(root, "server", "package.json"));
const hasClient = existsSync(resolve(root, "client", "package.json"));

if (!hasServer && !hasClient) {
  console.log(
    "Blackout Crew harness is ready. Game packages (server/, client/) have not been scaffolded yet.",
  );
  console.log("Run `npm run check` to verify the harness, or pick an issue to start building.");
  process.exit(0);
}

const children = [];
const npmCmd = process.platform === "win32" ? "npm.cmd" : "npm";

if (hasServer) {
  children.push(
    spawn(npmCmd, ["--prefix", "server", "run", "dev"], { stdio: "inherit", shell: false }),
  );
}

if (hasClient) {
  children.push(
    spawn(npmCmd, ["--prefix", "client", "run", "dev"], { stdio: "inherit", shell: false }),
  );
}

const shutdown = () => {
  for (const child of children) {
    if (!child.killed) child.kill();
  }
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
