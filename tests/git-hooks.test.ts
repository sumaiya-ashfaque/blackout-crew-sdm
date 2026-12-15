import { describe, expect, it } from "vitest";
import { validateCommitMessage } from "../scripts/check-commit-msg.mjs";
import { validateBranchName } from "../scripts/check-pre-push.mjs";

describe("Local git commit-msg guardrail", () => {
  it("accepts valid Conventional Commit with Refs #N and Co-Authored-By", () => {
    const msg = [
      "feat(game): add flashlight battery drain",
      "",
      "Refs #12",
      "",
      "Co-Authored-By: AI Agent <agent@users.noreply.github.com>",
    ].join("\n");
    const res = validateCommitMessage(msg);
    expect(res.ok).toBe(true);
    expect(res.errors).toEqual([]);
    expect(res.warnings).toEqual([]);
  });

  it("rejects non-conventional subject lines", () => {
    const res = validateCommitMessage("added flashlight stuff\n\nRefs #12");
    expect(res.ok).toBe(false);
    expect(res.errors.some((e) => /Conventional Commits/i.test(e))).toBe(true);
  });

  it("rejects commits missing an issue reference", () => {
    const res = validateCommitMessage("feat: add fuse pickup");
    expect(res.ok).toBe(false);
    expect(res.errors.some((e) => /issue reference/i.test(e))).toBe(true);
  });

  it("allows bootstrap commit only when allowBootstrap is explicitly set", () => {
    const res = validateCommitMessage("chore(harness): bootstrap repository harness", {
      allowBootstrap: true,
    });
    expect(res.ok).toBe(true);
  });
});

describe("Local git pre-push branch guardrail", () => {
  it("accepts valid <type>/<issue>-<desc> branch names", () => {
    expect(validateBranchName("feat/12-flashlight-cone").ok).toBe(true);
    expect(validateBranchName("fix/45-reconnect-sync").ok).toBe(true);
    expect(validateBranchName("chore/3-add-evals").ok).toBe(true);
  });

  it("rejects direct pushes to main and malformed branch names", () => {
    expect(validateBranchName("main").ok).toBe(false);
    expect(validateBranchName("feature/add-lights").ok).toBe(false);
    expect(validateBranchName("feat/no-issue-number").ok).toBe(false);
  });
});
