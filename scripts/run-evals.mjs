import { execFileSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";

const root = process.cwd();
const evalsDir = resolve(root, "evals");
const expectFail = process.argv.includes("--expect-fail");

if (!existsSync(evalsDir)) {
  console.error("No evals/ directory found.");
  process.exit(1);
}

const tasks = readdirSync(evalsDir, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();

let passed = 0;
let failed = 0;

console.log(`Running ${tasks.length} agent eval check(s) against ${root}...\n`);

for (const task of tasks) {
  const checkPath = join(evalsDir, task, "check.mjs");
  const taskPath = join(evalsDir, task, "task.md");
  if (!existsSync(taskPath) || !existsSync(checkPath)) {
    console.log(`[SKIP] ${task} (missing task.md or check.mjs)`);
    failed++;
    continue;
  }

  try {
    execFileSync(process.execPath, [checkPath, "--cwd", root], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    console.log(`[PASS] ${task}`);
    passed++;
  } catch (err) {
    const raw = String(err.stderr || err.stdout || err.message).replace(/\r\n/g, "\n");
    const lines = raw
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    const errLine = lines.find((l) => /AssertionError|Error:/i.test(l)) ?? lines[0] ?? "failed";
    console.log(`[FAIL] ${task} -> ${errLine}`);
    failed++;
  }
}

console.log(`\nSummary: ${passed} passed, ${failed} failed (total ${tasks.length}).`);

if (expectFail) {
  if (passed > 0) {
    console.error(
      "ERROR: Baseline integrity violation — one or more evals passed before being solved!",
    );
    process.exit(1);
  }
  console.log("Baseline integrity verified: 0 evals pass trivially on unmodified main.");
  process.exit(0);
}

process.exit(failed === 0 ? 0 : 1);
