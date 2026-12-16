import { describe, expect, it } from "vitest";
import {
  findIlluminatingFreezer,
  hasLineOfSight,
  isPointInLightCone,
  segmentIntersectsRect,
} from "./lighting.js";
import { DOWNTOWN_DISTRICT } from "./map.js";
import { PLAYER_RADIUS, type PlayerState } from "./types.js";

function makePlayer(id: string, overrides: Partial<PlayerState> = {}): PlayerState {
  return {
    id,
    name: id,
    role: "floodlight",
    isBot: false,
    isHost: true,
    ready: true,
    connected: true,
    x: 600,
    y: 520,
    radius: PLAYER_RADIUS,
    aimAngle: 0,
    carryingFuse: false,
    stunTimerSec: 0,
    pingCooldownSec: 0,
    interactingSubstationId: null,
    ...overrides,
  };
}

describe("directional floodlight cone and line-of-sight rules", () => {
  it("detects targets inside cone range and handles angle wrapping near PI / -PI", () => {
    expect(isPointInLightCone({ x: 800, y: 520 }, 0, 350, 0.45, { x: 1000, y: 540 }, 20)).toBe(
      true,
    );
    expect(isPointInLightCone({ x: 800, y: 520 }, 0, 350, 0.45, { x: 1300, y: 520 }, 20)).toBe(
      false,
    );

    // Aiming west near +PI while target lies slightly below (-PI + 0.1)
    expect(
      isPointInLightCone({ x: 800, y: 520 }, Math.PI - 0.05, 350, 0.45, { x: 600, y: 500 }, 20),
    ).toBe(true);
  });

  it("occludes floodlight beams behind solid city buildings", () => {
    const civicHall = DOWNTOWN_DISTRICT.obstacles[1]!; // x: 640..960, y: 120..260
    expect(segmentIntersectsRect({ x: 800, y: 50 }, { x: 800, y: 320 }, civicHall)).toBe(true);
    expect(hasLineOfSight({ x: 800, y: 50 }, { x: 800, y: 320 })).toBe(false);
    expect(
      isPointInLightCone({ x: 800, y: 320 }, -Math.PI / 2, 350, 0.45, { x: 800, y: 60 }, 15),
    ).toBe(false);
  });

  it("only freezes shadows for roles with beamFreezesShadows enabled", () => {
    const el = makePlayer("p1", { role: "electrician", x: 700, y: 520, aimAngle: 0 });
    const fl = makePlayer("p2", { role: "floodlight", x: 700, y: 520, aimAngle: 0 });
    expect(findIlluminatingFreezer([el], { x: 800, y: 520 }, 20)).toBeNull();
    expect(findIlluminatingFreezer([el, fl], { x: 800, y: 520 }, 20)).toBe("p2");
  });
});
