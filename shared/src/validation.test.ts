import { describe, expect, it } from "vitest";
import {
  isValidPingKind,
  isValidRole,
  sanitizePlayerInput,
  sanitizePlayerName,
} from "./validation.js";

describe("client payload sanitization and validation", () => {
  it("clamps movement axes, normalizes angles, and strips invalid ping types", () => {
    const clean = sanitizePlayerInput({
      moveX: 5,
      moveY: -3,
      aimAngle: Math.PI * 3,
      interact: 1,
      ping: "invalid_ping",
    });
    expect(clean.moveX).toBe(1);
    expect(clean.moveY).toBe(-1);
    expect(Math.abs(clean.aimAngle)).toBeCloseTo(Math.PI, 5);
    expect(clean.interact).toBe(true);
    expect(clean.ping).toBeNull();
  });

  it("handles NaN, Infinity, null, and non-object inputs safely", () => {
    const fromBad = sanitizePlayerInput({
      moveX: Number.NaN,
      moveY: Number.POSITIVE_INFINITY,
      aimAngle: Number.NEGATIVE_INFINITY,
      interact: false,
      ping: "need_light",
    });
    expect(fromBad).toEqual({
      moveX: 0,
      moveY: 0,
      aimAngle: 0,
      interact: false,
      ping: "need_light",
    });
    expect(sanitizePlayerInput(null)).toEqual({
      moveX: 0,
      moveY: 0,
      aimAngle: 0,
      interact: false,
      ping: null,
    });
  });

  it("validates roles, pings, and sanitizes player display names", () => {
    expect(isValidRole("floodlight")).toBe(true);
    expect(isValidRole("admin")).toBe(false);
    expect(isValidPingKind("hold_breaker")).toBe(true);
    expect(isValidPingKind("spam")).toBe(false);

    expect(sanitizePlayerName("  <script>Ada</script>  ")).toBe("scriptAdascript");
    expect(sanitizePlayerName("   ", "Lineman")).toBe("Lineman");
    expect(
      sanitizePlayerName("A very long operator nickname exceeding eighteen chars").length,
    ).toBeLessThanOrEqual(18);
  });
});
