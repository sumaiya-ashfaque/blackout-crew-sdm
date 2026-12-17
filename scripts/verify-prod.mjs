import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { createServer } from "node:net";
import { resolve } from "node:path";

const rootDir = process.cwd();
const serverEntry = resolve(rootDir, "server/dist/index.js");
const clientIndex = resolve(rootDir, "client/dist/index.html");

assert.ok(
  existsSync(serverEntry),
  `Missing compiled server entry: ${serverEntry}. Run npm run build first.`,
);
assert.ok(
  existsSync(clientIndex),
  `Missing built client bundle: ${clientIndex}. Run npm run build first.`,
);

function getFreePort() {
  return new Promise((resolvePort, reject) => {
    const srv = createServer();
    srv.listen(0, "127.0.0.1", () => {
      const addr = srv.address();
      if (!addr || typeof addr === "string") {
        srv.close(() => reject(new Error("Could not allocate free port")));
        return;
      }
      const { port } = addr;
      srv.close(() => resolvePort(port));
    });
    srv.on("error", reject);
  });
}

async function waitForHealth(baseUrl, timeoutMs = 10_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${baseUrl}/health`);
      if (res.status === 200) return res;
    } catch {
      // Server still starting
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Timed out waiting for ${baseUrl}/health`);
}

const port = await getFreePort();
const baseUrl = `http://127.0.0.1:${port}`;

const child = spawn(process.execPath, [serverEntry], {
  cwd: rootDir,
  env: {
    ...process.env,
    NODE_ENV: "production",
    HOST: "127.0.0.1",
    PORT: String(port),
  },
  stdio: ["ignore", "pipe", "pipe"],
});

let stderr = "";
child.stderr.on("data", (chunk) => {
  stderr += chunk.toString();
});

try {
  const healthRes = await waitForHealth(baseUrl);
  const health = await healthRes.json();
  assert.equal(health.ok, true);
  assert.equal(health.status, "ok");
  assert.equal(health.game, "blackout-crew");
  assert.equal(typeof health.activeRooms, "number");

  const rootRes = await fetch(`${baseUrl}/`);
  assert.equal(rootRes.status, 200);
  const html = await rootRes.text();
  assert.ok(html.includes('<div id="app"></div>'), "Expected compiled Vite index.html at GET /");

  const missingRes = await fetch(`${baseUrl}/api/rooms/NOPE99`);
  assert.equal(missingRes.status, 404);

  console.log(`Production smoke check PASSED at ${baseUrl}`);
} catch (err) {
  console.error("Production smoke check FAILED:", err);
  if (stderr) console.error("Server stderr:\n", stderr);
  process.exitCode = 1;
} finally {
  child.kill("SIGTERM");
  await new Promise((resolveExit) => {
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      resolveExit();
    }, 3000);
    child.once("exit", () => {
      clearTimeout(timer);
      resolveExit();
    });
  });
}
