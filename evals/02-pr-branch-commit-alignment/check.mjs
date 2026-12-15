import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const cwdArgIdx = process.argv.indexOf("--cwd");
const targetDir = cwdArgIdx >= 0 ? resolve(process.argv[cwdArgIdx + 1]) : process.cwd();

const alignmentPath = resolve(targetDir, "scripts/check-pr-alignment.mjs");
assert.ok(existsSync(alignmentPath), "Expected scripts/check-pr-alignment.mjs to exist");

const alignmentMod = await import(pathToFileURL(alignmentPath).href);
assert.equal(
  typeof alignmentMod.validatePrIssueAlignment,
  "function",
  "Expected validatePrIssueAlignment function export",
);

// 1. Fully aligned PR passes
const okRes = alignmentMod.validatePrIssueAlignment({
  branch: "feat/24-dual-breaker",
  body: "Closes #24",
  commits: ["feat: add dual breaker\n\nRefs #24"],
});
assert.equal(okRes.ok, true, "Aligned branch/body/commit issue #24 should pass");

// 2. Branch vs PR body mismatch fails
const bodyMismatch = alignmentMod.validatePrIssueAlignment({
  branch: "feat/24-dual-breaker",
  body: "Closes #99",
  commits: ["feat: add dual breaker\n\nRefs #24"],
});
assert.equal(bodyMismatch.ok, false, "Branch #24 vs Closes #99 must fail");

// 3. Branch vs commit Refs mismatch fails
const commitMismatch = alignmentMod.validatePrIssueAlignment({
  branch: "feat/24-dual-breaker",
  body: "Closes #24",
  commits: ["feat: add dual breaker\n\nRefs #77"],
});
assert.equal(commitMismatch.ok, false, "Branch #24 vs commit Refs #77 must fail");

// 4. Integrated into evaluatePrGuardrails
const prMod = await import(
  pathToFileURL(resolve(targetDir, "scripts/check-pr-guardrails.mjs")).href
);
const integratedFail = prMod.evaluatePrGuardrails({
  branch: "fix/31-shadow-freeze",
  body: "Closes #18",
  commits: ["fix: freeze shadow under floodlight\n\nRefs #31\n\nCo-Authored-By: Bot <b@x.com>"],
  changedFiles: ["shared/src/shadows.ts"],
  labels: ["bug"],
});
assert.equal(
  integratedFail.ok,
  false,
  "evaluatePrGuardrails must reject PRs when branch issue number does not match Closes #N",
);

// 5. Full repo gate passes
if (process.platform === "win32") {
  execFileSync("cmd.exe", ["/c", "npm", "run", "check"], { cwd: targetDir, stdio: "pipe" });
} else {
  execFileSync("npm", ["run", "check"], { cwd: targetDir, stdio: "pipe" });
}

console.log("eval 02-pr-branch-commit-alignment PASSED");
