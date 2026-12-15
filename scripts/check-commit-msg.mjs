import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const CONVENTIONAL_RE =
  /^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\([\w./-]+\))?!?: \S/;
export const ISSUE_REF_RE = /(^|\n)\s*(refs|closes|fixes|resolves)\s+#\d+/i;
export const CO_AUTHOR_RE = /^co-authored-by:/im;

/**
 * Validate a commit message against project harness rules (Conventional Commits + Refs #N).
 * @param {string} rawMessage
 * @param {{ allowBootstrap?: boolean }} [opts]
 * @returns {{ ok: boolean; errors: string[]; warnings: string[] }}
 */
export function validateCommitMessage(rawMessage, opts = {}) {
  const cleaned = String(rawMessage ?? "")
    .replace(/\r\n/g, "\n")
    .split("\n")
    .filter((line) => !line.startsWith("#"))
    .join("\n")
    .trim();

  if (!cleaned) {
    return { ok: false, errors: ["Commit message cannot be empty."], warnings: [] };
  }

  const firstLine = cleaned.split("\n")[0] ?? "";
  if (/^Merge (branch|pull request|remote-tracking branch)\b/.test(firstLine)) {
    return { ok: true, errors: [], warnings: [] };
  }

  const errors = [];
  const warnings = [];

  if (!CONVENTIONAL_RE.test(firstLine)) {
    errors.push(
      `Subject must follow Conventional Commits ("<type>(optional-scope): <summary>"). Got: "${firstLine}"`,
    );
  }

  if (!opts.allowBootstrap && !ISSUE_REF_RE.test(cleaned)) {
    errors.push(
      'Commit body must include an issue reference on its own line (e.g. "Refs #12" or "Closes #12").',
    );
  }

  if (!CO_AUTHOR_RE.test(cleaned)) {
    warnings.push(
      'No "Co-Authored-By:" trailer found. Keep the AI Co-Authored-By trailer for AI-assisted commits.',
    );
  }

  return { ok: errors.length === 0, errors, warnings };
}

function main() {
  const msgPath = process.argv[2];
  if (!msgPath) {
    console.error("Usage: node scripts/check-commit-msg.mjs <commit-msg-file>");
    process.exit(2);
  }

  const raw = readFileSync(msgPath, "utf8");
  const result = validateCommitMessage(raw, {
    allowBootstrap: process.env.ALLOW_MAIN_BOOTSTRAP === "1",
  });

  for (const w of result.warnings) {
    console.warn(`[commit-msg warning] ${w}`);
  }

  if (!result.ok) {
    console.error("[commit-msg blocked] Commit message does not satisfy CLAUDE.md rules:");
    for (const err of result.errors) {
      console.error(`  - ${err}`);
    }
    console.error(
      "\nExample:\n  feat: add flashlight battery drain rule\n\n  Refs #12\n\n  Co-Authored-By: AI Agent <agent@users.noreply.github.com>",
    );
    process.exit(1);
  }
}

if (process.argv[1] && resolve(fileURLToPath(import.meta.url)) === resolve(process.argv[1])) {
  main();
}
