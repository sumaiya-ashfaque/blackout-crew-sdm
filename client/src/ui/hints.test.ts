import { describe, expect, it } from "vitest";
import { computeObjectiveHint } from "./hints.js";

describe("contextual role-aware objective hints", () => {
  it("prioritizes teammate dual-breaker hold over general hints", () => {
    const hint = computeObjectiveHint({
      role: "electrician",
      carryingFuse: true,
      stunTimerSec: 0,
      hasUnfrozenShadowNearTeam: false,
      stormSurgeActive: false,
      stormWarningSec: 0,
      substations: [
        {
          id: "sub-5",
          name: "Central HV Core",
          kind: "dual_breaker",
          status: "needs_wiring",
          breakers: [
            { id: "A", heldByPlayerId: "p1" },
            { id: "B", heldByPlayerId: "" },
          ],
        },
      ],
    });
    expect(hint).toMatch(/Central HV Core/i);
    expect(hint).toMatch(/paired switch/i);
  });

  it("guides Floodlight players to freeze shadows and Electricians to fetch fuses", () => {
    const flHint = computeObjectiveHint({
      role: "floodlight",
      carryingFuse: false,
      stunTimerSec: 0,
      hasUnfrozenShadowNearTeam: true,
      stormSurgeActive: false,
      stormWarningSec: 0,
      substations: [],
    });
    expect(flHint).toMatch(/Floodlight cone/i);

    const elHint = computeObjectiveHint({
      role: "electrician",
      carryingFuse: false,
      stunTimerSec: 0,
      hasUnfrozenShadowNearTeam: false,
      stormSurgeActive: false,
      stormWarningSec: 0,
      substations: [
        { id: "sub-1", name: "North Plaza Relay", kind: "standard", status: "blown", breakers: [] },
      ],
    });
    expect(elHint).toMatch(/Fuse Depot/i);
  });
});
