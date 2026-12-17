import { DOWNTOWN_DISTRICT, isPointWalkable } from "@blackout-crew/shared";
import { describe, expect, it } from "vitest";
import { computeSteeringVector, findWaypointPath } from "./navigation.js";

describe("bot obstacle-aware waypoint navigation", () => {
  it("takes a direct path along clear corridors", () => {
    const path = findWaypointPath({ x: 750, y: 520 }, { x: 850, y: 520 });
    expect(path).toHaveLength(1);
    expect(path[0]).toEqual({ x: 850, y: 520 });
  });

  it("routes around Civic Hall obstacle without placing waypoints inside buildings", () => {
    // Civic Hall blocks y: 120..260, x: 640..960
    const path = findWaypointPath({ x: 800, y: 340 }, { x: 800, y: 65 });
    expect(path.length).toBeGreaterThan(1);
    for (const wp of path) {
      expect(isPointWalkable(wp.x, wp.y, 16, DOWNTOWN_DISTRICT)).toBe(true);
    }
  });

  it("returns normalized steering vectors and zero vector at destination", () => {
    const steer = computeSteeringVector({ x: 750, y: 520 }, { x: 1110, y: 530 });
    expect(Math.hypot(steer.moveX, steer.moveY)).toBeCloseTo(1, 4);
    expect(steer.moveX).toBeGreaterThan(0.9);

    const arrived = computeSteeringVector({ x: 500, y: 500 }, { x: 502, y: 501 });
    expect(arrived.moveX).toBe(0);
    expect(arrived.moveY).toBe(0);
  });
});
