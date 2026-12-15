import { describe, expect, it } from "vitest";
import { evaluateToolUse } from "../scripts/claude-guard.mjs";

describe("Claude PreToolUse agent guard", () => {
  it("blocks --no-verify, direct pushes to main, PR merges, and unauthorized Accepted edits", () => {
    expect(
      evaluateToolUse({
        tool_name: "Bash",
        tool_input: { command: "git commit --no-verify -m 'oops'" },
      }).allow,
    ).toBe(false);

    expect(
      evaluateToolUse({
        tool_name: "Bash",
        tool_input: { command: "git push origin main" },
      }).allow,
    ).toBe(false);

    expect(
      evaluateToolUse({
        tool_name: "Bash",
        tool_input: { command: "gh pr merge 12 --squash" },
      }).allow,
    ).toBe(false);

    expect(
      evaluateToolUse({
        tool_name: "Bash",
        tool_input: { command: "gh project item-edit --id X --single-select-option-id Accepted" },
      }).allow,
    ).toBe(false);

    expect(
      evaluateToolUse({
        tool_name: "Bash",
        tool_input: { command: "gh issue edit 12 --add-label qa-accepted" },
      }).allow,
    ).toBe(false);
  });

  it("blocks edits to protected security/hook files unless explicitly approved", () => {
    expect(
      evaluateToolUse({
        tool_name: "Edit",
        tool_input: { file_path: ".github/workflows/security.yml" },
      }).allow,
    ).toBe(false);

    expect(
      evaluateToolUse({
        tool_name: "Edit",
        tool_input: { file_path: ".github/workflows/ci.yml" },
      }).allow,
    ).toBe(false);

    expect(
      evaluateToolUse({
        tool_name: "Write",
        tool_input: { file_path: "scripts/check-pr-guardrails.mjs" },
      }).allow,
    ).toBe(false);

    expect(
      evaluateToolUse({
        tool_name: "Edit",
        tool_input: { file_path: "scripts/claude-guard.mjs" },
      }).allow,
    ).toBe(false);

    expect(
      evaluateToolUse(
        {
          tool_name: "Edit",
          tool_input: { file_path: ".github/workflows/security.yml" },
        },
        { allowHarnessEdit: true },
      ).allow,
    ).toBe(true);
  });

  it("allows normal safe development commands and source file edits", () => {
    expect(
      evaluateToolUse({
        tool_name: "Bash",
        tool_input: { command: "npm run check" },
      }).allow,
    ).toBe(true);

    expect(
      evaluateToolUse({
        tool_name: "Edit",
        tool_input: { file_path: "shared/src/substation.ts" },
      }).allow,
    ).toBe(true);
  });
});
