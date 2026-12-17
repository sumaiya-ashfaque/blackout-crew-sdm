import { DOWNTOWN_DISTRICT } from "@blackout-crew/shared";
import { describe, expect, it } from "vitest";
import { computeNearbyInteractPrompt } from "./interactPromptRenderer.js";

describe("in-range interact prompt detection", () => {
  it("prompts to pick up a fuse when standing near a Fuse Depot empty-handed", () => {
    const depot = DOWNTOWN_DISTRICT.fuseDepots[0]!;
    const prompt = computeNearbyInteractPrompt(
      { id: "p1", x: depot.x + 8, y: depot.y, carryingFuse: false, stunTimerSec: 0 },
      [],
      DOWNTOWN_DISTRICT,
    );
    expect(prompt).not.toBeNull();
    expect(prompt?.text).toContain("PICK UP FUSE");
    expect(prompt?.tone).toBe("action");
  });

  it("warns when at a blown substation without a fuse and prompts install when carrying one", () => {
    const sub = {
      id: "sub-1",
      kind: "standard",
      x: 400,
      y: 300,
      radius: 38,
      status: "blown",
      progress: 0,
      breakers: [],
    };

    const warn = computeNearbyInteractPrompt(
      { id: "p1", x: 410, y: 300, carryingFuse: false, stunTimerSec: 0 },
      [sub],
      DOWNTOWN_DISTRICT,
    );
    expect(warn?.tone).toBe("warn");
    expect(warn?.text).toContain("FUSE");

    const install = computeNearbyInteractPrompt(
      { id: "p1", x: 410, y: 300, carryingFuse: true, stunTimerSec: 0 },
      [sub],
      DOWNTOWN_DISTRICT,
    );
    expect(install?.tone).toBe("action");
    expect(install?.text).toContain("INSTALL FUSE");
  });

  it("highlights partner sync urgency on dual-breaker pads", () => {
    const dual = {
      id: "sub-dual",
      kind: "dual_breaker",
      x: 800,
      y: 300,
      radius: 40,
      status: "needs_wiring",
      progress: 40,
      breakers: [
        { id: "A", x: 750, y: 300, radius: 28, heldByPlayerId: "p2" },
        { id: "B", x: 850, y: 300, radius: 28, heldByPlayerId: "" },
      ],
    };

    const prompt = computeNearbyInteractPrompt(
      { id: "p1", x: 852, y: 300, carryingFuse: false, stunTimerSec: 0 },
      [dual],
      DOWNTOWN_DISTRICT,
    );
    expect(prompt?.tone).toBe("sync");
    expect(prompt?.text).toContain("SWITCH B");
    expect(prompt?.text).toContain("SYNC NOW");
  });
});
