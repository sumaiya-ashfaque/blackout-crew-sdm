import { describe, expect, it } from "vitest";
import {
  evaluatePrGuardrails,
  findProtectedFileChanges,
  validatePrBody,
} from "../scripts/check-pr-guardrails.mjs";

describe("PR guardrails validation", () => {
  it("extracts linked issue number from PR body", () => {
    const good = validatePrBody("## Linked issue\n\nCloses #42\n");
    expect(good.ok).toBe(true);
    expect(good.issueNumber).toBe(42);

    const bad = validatePrBody("No issue link here");
    expect(bad.ok).toBe(false);
    expect(bad.issueNumber).toBeNull();
  });

  it("blocks protected harness edits unless PR has the harness label", () => {
    const basePr = {
      branch: "feat/15-power-grid",
      body: "Closes #15",
      commits: ["feat: tweak workflow\n\nRefs #15\n\nCo-Authored-By: Bot <bot@example.com>"],
      changedFiles: [".github/workflows/security.yml"],
      labels: ["feat"],
    };

    const blocked = evaluatePrGuardrails(basePr);
    expect(blocked.ok).toBe(false);
    expect(blocked.errors.some((e) => /Protected harness files/i.test(e))).toBe(true);

    const allowed = evaluatePrGuardrails({ ...basePr, labels: ["feat", "harness"] });
    expect(allowed.ok).toBe(true);
  });

  it("identifies protected harness paths accurately", () => {
    expect(findProtectedFileChanges(["README.md", "shared/src/rules.ts"])).toEqual([]);
    expect(
      findProtectedFileChanges([
        ".githooks/commit-msg",
        ".claude/settings.json",
        "scripts/check-pr-alignment.mjs",
        "README.md",
      ]),
    ).toEqual([".githooks/commit-msg", ".claude/settings.json", "scripts/check-pr-alignment.mjs"]);
  });
});
