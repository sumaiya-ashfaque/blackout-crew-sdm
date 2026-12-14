import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";

if (process.env.CI === "true" || !existsSync(".git") || !existsSync(".githooks")) {
  process.exit(0);
}

try {
  execFileSync("git", ["config", "core.hooksPath", ".githooks"], { stdio: "ignore" });
} catch {
  // Non-fatal in environments without git on PATH.
}
