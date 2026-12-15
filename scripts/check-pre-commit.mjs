import { execFileSync } from "node:child_process";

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

const branch = currentBranch();
if ((branch === "main" || branch === "master") && process.env.ALLOW_MAIN_BOOTSTRAP !== "1") {
  console.error(`[pre-commit blocked] Direct commits to "${branch}" are forbidden by CLAUDE.md.`);
  console.error(
    "Create an issue branch first: git checkout -b <type>/<issue-number>-<short-description>",
  );
  process.exit(1);
}
