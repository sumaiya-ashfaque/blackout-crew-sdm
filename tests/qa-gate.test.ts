import { describe, expect, it } from "vitest";
import { evaluateQaGate } from "../scripts/check-qa-gate.mjs";

describe("Human QA -> Accepted gate", () => {
  it("blocks when issue is still in QA", () => {
    const res = evaluateQaGate({ issueNumber: 12, projectStatus: "QA" });
    expect(res.ok).toBe(false);
    expect(res.reason).toMatch(/QA -> Accepted/i);
  });

  it("passes when human moves issue to Accepted on Project board", () => {
    const res = evaluateQaGate({ issueNumber: 12, projectStatus: "Accepted" });
    expect(res.ok).toBe(true);
  });

  it("passes via human-only qa-accepted label fallback when Project token is unset", () => {
    expect(evaluateQaGate({ issueNumber: 12, issueLabels: ["feat"] }).ok).toBe(false);
    expect(evaluateQaGate({ issueNumber: 12, issueLabels: ["feat", "qa-accepted"] }).ok).toBe(true);
  });
});
