import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const BRANCH_NAME_RE =
  /^(feat|fix|docs|style|refactor|perf|test|build|ci|chore)\/\d+-[\w.-]+$/;

/**
 * Validate branch name against project harness rules.
 * @param {string} branch
 * @param {{ allowBootstrap?: boolean }} [opts]
 * @returns {{ ok: boolean; error?: string }}
 */
export function validateBranchName(branch, opts = {}) {
  if (!branch) {
    return { ok: false, error: "Could not determine current git branch." };
  }
  if (branch === "main" || branch === "master") {
    if (opts.allowBootstrap) return { ok: true };
    return {
      ok: false,
      error: `Direct pushes to "${branch}" are blocked. Push a feature branch and open a pull request.`,
    };
  }
  if (!BRANCH_NAME_RE.test(branch)) {
    return {
      ok: false,
      error: `Branch "${branch}" must match "<type>/<issue-number>-<short-description>" (e.g. feat/12-substation-wiring).`,
    };
  }
  return { ok: true };
}

function currentBranch() {
  try {
    return execFileSync("git", ["symbolic-ref", "--short", "HEAD"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "";
  }
}

function main() {
  const branch = currentBranch();
  const res = validateBranchName(branch, {
    allowBootstrap: process.env.ALLOW_MAIN_BOOTSTRAP === "1",
  });
  if (!res.ok) {
    console.error(`[pre-push blocked] ${res.error}`);
    process.exit(1);
  }
}

if (process.argv[1] && resolve(fileURLToPath(import.meta.url)) === resolve(process.argv[1])) {
  main();
}
