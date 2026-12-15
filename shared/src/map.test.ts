import { describe, expect, it } from "vitest";
import {
  DOWNTOWN_DISTRICT,
  FUSE_DEPOTS,
  PLAYER_SPAWNS,
  SHADOW_SPAWNS,
  circleIntersectsRect,
  createInitialSubstations,
  isPointWalkable,
} from "./map.js";
import { PLAYER_RADIUS, SHADOW_RADIUS } from "./types.js";

describe("Blackout Crew district map geometry", () => {
  it("places all player spawns, shadow spawns, and fuse depots in walkable corridors", () => {
    for (const pt of PLAYER_SPAWNS) {
      expect(isPointWalkable(pt.x, pt.y, PLAYER_RADIUS)).toBe(true);
    }
    for (const pt of SHADOW_SPAWNS) {
      expect(isPointWalkable(pt.x, pt.y, SHADOW_RADIUS)).toBe(true);
    }
    for (const depot of FUSE_DEPOTS) {
      expect(isPointWalkable(depot.x, depot.y, PLAYER_RADIUS)).toBe(true);
    }
  });

  it("defines 5 substations (3 standard, 2 dual-breaker) clear of all buildings", () => {
    const subs = createInitialSubstations();
    expect(subs).toHaveLength(5);
    expect(subs.filter((s) => s.kind === "standard")).toHaveLength(3);
    expect(subs.filter((s) => s.kind === "dual_breaker")).toHaveLength(2);

    for (const sub of subs) {
      expect(isPointWalkable(sub.x, sub.y, PLAYER_RADIUS)).toBe(true);
      if (sub.breakers) {
        for (const pad of sub.breakers) {
          expect(isPointWalkable(pad.x, pad.y, PLAYER_RADIUS)).toBe(true);
        }
      }
    }
  });

  it("detects obstacle collisions and map bounds accurately", () => {
    const firstBlock = DOWNTOWN_DISTRICT.obstacles[0]!;
    expect(
      circleIntersectsRect(
        firstBlock.x + firstBlock.w / 2,
        firstBlock.y + firstBlock.h / 2,
        10,
        firstBlock,
      ),
    ).toBe(true);
    expect(isPointWalkable(firstBlock.x + 20, firstBlock.y + 20, PLAYER_RADIUS)).toBe(false);
    expect(isPointWalkable(5, 5, PLAYER_RADIUS)).toBe(false);
  });
});
