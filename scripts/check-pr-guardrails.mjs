import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { validateCommitMessage } from "./check-commit-msg.mjs";
import { validateBranchName } from "./check-pre-push.mjs";

export const CLOSES_ISSUE_RE = /\b(close[sd]?|fix(e[sd])?|resolve[sd]?)\s+#(\d+)/i;

export const PROTECTED_HARNESS_PATTERNS = [
  /^\.github\/workflows\/(ci|security|guardrails|qa-gate)\.ya?ml$/i,
  /^\.githooks\//i,
  /^\.claude\/settings\.json$/i,
  /^scripts\/(check-commit-msg|check-pre-commit|check-pre-push|check-pr-guardrails|check-qa-gate|claude-guard)\.mjs$/i,
];

/**
 * Validate PR body contains a linking keyword (`Closes #N`).
 * @param {string} body
 */
export function validatePrBody(body) {
  const match = CLOSES_ISSUE_RE.exec(String(body ?? ""));
  if (!match) {
    return {
      ok: false,
      issueNumber: null,
      error: 'PR description must reference its issue with "Closes #<N>" (or Fixes/Resolves #<N>).',
    };
  }
  return { ok: true, issueNumber: Number(match[3]), error: null };
}

/**
 * Return list of protected harness files modified by a PR.
 * @param {string[]} changedFiles
 */
export function findProtectedFileChanges(changedFiles) {
  return changedFiles.filter((filePath) =>
    PROTECTED_HARNESS_PATTERNS.some((pattern) => pattern.test(filePath)),
  );
}

/**
 * Evaluate all PR guardrails from structured PR metadata.
 * @param {{ branch: string; body: string; commits: string[]; changedFiles: string[]; labels: string[] }} pr
 */
export function evaluatePrGuardrails(pr) {
  const errors = [];

  const branchRes = validateBranchName(pr.branch, { allowBootstrap: false });
  if (!branchRes.ok && branchRes.error) {
    errors.push(branchRes.error);
  }

  const bodyRes = validatePrBody(pr.body);
  if (!bodyRes.ok && bodyRes.error) {
    errors.push(bodyRes.error);
  }

  if (pr.commits.length === 0) {
    errors.push("Pull request contains no commits to validate.");
  }
  for (const [idx, msg] of pr.commits.entries()) {
    const commitRes = validateCommitMessage(msg, { allowBootstrap: false });
    if (!commitRes.ok) {
      for (const e of commitRes.errors) {
        errors.push(`Commit #${idx + 1}: ${e}`);
      }
    }
  }

  const protectedTouched = findProtectedFileChanges(pr.changedFiles);
  const hasHarnessLabel = pr.labels.some((l) => l.toLowerCase() === "harness");
  if (protectedTouched.length > 0 && !hasHarnessLabel) {
    errors.push(
      `Protected harness files modified without the "harness" PR label: ${protectedTouched.join(", ")}. Add the "harness" label and ensure an explicit harness issue authorizes this change.`,
    );
  }

  return { ok: errors.length === 0, errors, issueNumber: bodyRes.issueNumber };
}

function gitLines(args) {
  const out = execFileSync("git", args, { encoding: "utf8" }).trim();
  return out ? out.split("\n").filter(Boolean) : [];
}

function main() {
  const branch = process.env.PR_HEAD_REF ?? "";
  const body = process.env.PR_BODY ?? "";
  const baseSha = process.env.PR_BASE_SHA ?? "origin/main";
  const headSha = process.env.PR_HEAD_SHA ?? "HEAD";
  const labels = (process.env.PR_LABELS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const commitShas = gitLines(["rev-list", "--no-merges", `${baseSha}..${headSha}`]);
  const commits = commitShas.map((sha) =>
    execFileSync("git", ["show", "-s", "--format=%B", sha], { encoding: "utf8" }),
  );
  const changedFiles = gitLines(["diff", "--name-only", `${baseSha}...${headSha}`]);

  const result = evaluatePrGuardrails({ branch, body, commits, changedFiles, labels });

  if (!result.ok) {
    console.error("[PR Guardrails FAILED]");
    for (const err of result.errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log(
    `[PR Guardrails PASSED] Branch "${branch}", ${commits.length} commit(s), closes #${result.issueNumber}.`,
  );
}

if (process.argv[1] && resolve(fileURLToPath(import.meta.url)) === resolve(process.argv[1])) {
  main();
}
