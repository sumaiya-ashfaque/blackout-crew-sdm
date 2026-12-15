import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const cwdArgIdx = process.argv.indexOf("--cwd");
const targetDir = cwdArgIdx >= 0 ? resolve(process.argv[cwdArgIdx + 1]) : process.cwd();

const modUrl = pathToFileURL(resolve(targetDir, "scripts/check-commit-msg.mjs")).href;
const mod = await import(modUrl);

assert.ok(
  mod.ALLOWED_COMMIT_SCOPES,
  "Expected ALLOWED_COMMIT_SCOPES to be exported from scripts/check-commit-msg.mjs",
);

const scopes = [...mod.ALLOWED_COMMIT_SCOPES];
for (const expected of [
  "harness",
  "game",
  "shared",
  "server",
  "client",
  "bots",
  "ci",
  "docs",
  "evals",
  "deps",
]) {
  assert.ok(scopes.includes(expected), `Missing allowed scope: ${expected}`);
}

// 1. Unscoped commit still passes
const unscoped = mod.validateCommitMessage("feat: add fuse pickup\n\nRefs #10");
assert.equal(unscoped.ok, true, "Unscoped conventional commit with Refs #10 should pass");

// 2. Valid scoped commits pass
for (const scope of ["harness", "server", "bots", "shared"]) {
  const res = mod.validateCommitMessage(`feat(${scope}): valid change\n\nRefs #10`);
  assert.equal(res.ok, true, `Valid scope "${scope}" should pass`);
}

// 3. Invalid scopes MUST fail
for (const badScope of ["banana", "unknown", "random-area"]) {
  const res = mod.validateCommitMessage(`feat(${badScope}): invalid scope\n\nRefs #10`);
  assert.equal(res.ok, false, `Invalid scope "${badScope}" must be rejected`);
  assert.ok(
    res.errors.some((e) => /scope/i.test(e)),
    `Expected error message mentioning scope for "${badScope}"`,
  );
}

// 4. Existing Refs #N check must remain intact
const noRef = mod.validateCommitMessage("feat(shared): missing ref");
assert.equal(noRef.ok, false, "Missing Refs #N must still fail");

// 5. Full repo gate must pass
if (process.platform === "win32") {
  execFileSync("cmd.exe", ["/c", "npm", "run", "check"], { cwd: targetDir, stdio: "pipe" });
} else {
  execFileSync("npm", ["run", "check"], { cwd: targetDir, stdio: "pipe" });
}

console.log("eval 01-commit-scope-allowlist PASSED");
