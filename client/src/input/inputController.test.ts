import { describe, expect, it } from "vitest";
import { computeAimAngle, keysToMovementAxes } from "./inputController.js";

describe("client keyboard and mouse input mapping", () => {
  it("normalizes diagonal keyboard inputs and cancels opposing keys", () => {
    const diag = keysToMovementAxes({
      up: true,
      down: false,
      left: false,
      right: true,
      interact: false,
    });
    expect(Math.hypot(diag.moveX, diag.moveY)).toBeCloseTo(1, 5);
    expect(diag.moveX).toBeGreaterThan(0);
    expect(diag.moveY).toBeLessThan(0);

    const cancel = keysToMovementAxes({
      up: true,
      down: true,
      left: true,
      right: true,
      interact: false,
    });
    expect(cancel).toEqual({ moveX: 0, moveY: 0 });
  });

  it("computes aim angles accurately from player to cursor world coordinates", () => {
    expect(computeAimAngle(100, 100, 200, 100)).toBeCloseTo(0, 5);
    expect(computeAimAngle(100, 100, 100, 200)).toBeCloseTo(Math.PI / 2, 5);
    expect(computeAimAngle(100, 100, 0, 100)).toBeCloseTo(Math.PI, 5);
  });
});
