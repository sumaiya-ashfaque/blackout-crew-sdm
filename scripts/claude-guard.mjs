import { readFileSync } from "node:fs";
import { isAbsolute, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const PROTECTED_EDIT_PATHS = [
  /^\.?\/?\.github\/workflows\/(ci|security|guardrails)\.ya?ml$/i,
  /^\.?\/?\.githooks\//i,
  /^\.?\/?\.claude\/settings\.json$/i,
  /^\.?\/?scripts\/(check-.+|claude-guard)\.mjs$/i,
];

const BLOCKED_BASH_PATTERNS = [
  {
    pattern: /\bgit\s+(commit|push)\b[^\n]*--no-verify\b/i,
    reason: "Using --no-verify to skip .githooks/ guardrails is forbidden by CLAUDE.md.",
  },
  {
    pattern: /\bgit\s+push\b[^\n]*\b(origin\s+)?(HEAD:)?(main|master)\b/i,
    reason: "Direct pushes to main/master are forbidden. Open a pull request from an issue branch.",
  },
  {
    pattern: /\bgh\s+pr\s+merge\b/i,
    reason:
      "Agents must not merge pull requests. Move the issue to QA and wait for a human to mark it Accepted and merge.",
  },
  {
    pattern: /\bgh\s+project\s+item-edit\b[^\n]*(Accepted|Done)\b/i,
    reason:
      'Human gate violation: agents may move issues at most to "QA", never "Accepted" or "Done".',
  },
  {
    pattern: /\bgh\s+(issue|pr)\s+edit\b[^\n]*--add-label\s+["']?qa-accepted["']?/i,
    reason: 'Human gate violation: only a human reviewer may apply the "qa-accepted" label.',
  },
];

/**
 * Evaluate a Claude Code PreToolUse hook payload.
 * @param {{ tool_name?: string; tool_input?: Record<string, unknown> }} payload
 * @param {{ allowHarnessEdit?: boolean }} [opts]
 * @returns {{ allow: boolean; reason?: string }}
 */
export function evaluateToolUse(payload, opts = {}) {
  const toolName = String(payload?.tool_name ?? "");
  const input = payload?.tool_input ?? {};

  if (toolName === "Bash") {
    const command = String(input.command ?? "");
    for (const rule of BLOCKED_BASH_PATTERNS) {
      if (rule.pattern.test(command)) {
        return { allow: false, reason: rule.reason };
      }
    }
    return { allow: true };
  }

  if (["Edit", "Write", "MultiEdit"].includes(toolName)) {
    const rawInput = String(input.file_path ?? input.path ?? "");
    const rawPath = rawInput.replace(/\\/g, "/");
    const relPath = isAbsolute(rawInput)
      ? relative(process.cwd(), rawInput).replace(/\\/g, "/")
      : rawPath.replace(/^\.\//, "");
    if (
      !opts.allowHarnessEdit &&
      PROTECTED_EDIT_PATHS.some((re) => re.test(relPath) || re.test(rawPath))
    ) {
      return {
        allow: false,
        reason: `Editing protected harness file "${rawPath}" requires a harness issue and HARNESS_EDIT_APPROVED=1.`,
      };
    }
    return { allow: true };
  }

  return { allow: true };
}

function main() {
  let raw = "";
  try {
    raw = readFileSync(0, "utf8");
  } catch {
    process.exit(0);
  }
  if (!raw.trim()) process.exit(0);

  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    process.exit(0);
  }

  const decision = evaluateToolUse(payload, {
    allowHarnessEdit: process.env.HARNESS_EDIT_APPROVED === "1",
  });

  if (!decision.allow) {
    console.error(`[claude-guard blocked] ${decision.reason}`);
    process.stdout.write(
      JSON.stringify({
        hookSpecificOutput: {
          hookEventName: "PreToolUse",
          permissionDecision: "deny",
          permissionDecisionReason: decision.reason,
        },
      }),
    );
    process.exit(2);
  }
}

if (process.argv[1] && resolve(fileURLToPath(import.meta.url)) === resolve(process.argv[1])) {
  main();
}
