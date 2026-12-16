import { describe, expect, it } from "vitest";
import { EntityInterpolator, lerpAngle } from "./interpolator.js";

describe("client 60fps entity interpolator", () => {
  it("interpolates angles along the shortest arc across the PI / -PI seam", () => {
    const mid = lerpAngle(Math.PI - 0.1, -Math.PI + 0.1, 0.5);
    expect(Math.abs(Math.abs(mid) - Math.PI)).toBeLessThan(0.05);
  });

  it("smooths small movements, snaps large teleports, and prunes departed entities", () => {
    const interp = new EntityInterpolator();
    interp.step("p1", { x: 100, y: 100, aimAngle: 0 }, 0.016);
    const smooth = interp.step("p1", { x: 140, y: 100, aimAngle: 0 }, 0.016);
    expect(smooth.x).toBeGreaterThan(100);
    expect(smooth.x).toBeLessThan(140);

    // Teleport > 260px snaps immediately
    const snap = interp.step("p1", { x: 800, y: 800, aimAngle: 1 }, 0.016);
    expect(snap.x).toBe(800);
    expect(snap.y).toBe(800);

    interp.prune(new Set());
    const fresh = interp.step("p1", { x: 10, y: 20, aimAngle: 0 }, 0.016);
    expect(fresh).toEqual({ x: 10, y: 20, aimAngle: 0 });
  });
});
