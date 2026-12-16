import { describe, expect, it } from "vitest";
import { DOWNTOWN_DISTRICT } from "./map.js";
import { resolveCircleMap, stepPlayerMovement } from "./movement.js";
import { getRoleSpec } from "./roles.js";
import { PLAYER_RADIUS, type PlayerState } from "./types.js";

function makePlayer(overrides: Partial<PlayerState> = {}): PlayerState {
  return {
    id: "p1",
    name: "Ada",
    role: "electrician",
    isBot: false,
    isHost: true,
    ready: true,
    connected: true,
    x: 800,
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

describe("deterministic player movement and wall sliding", () => {
  it("normalizes diagonal input so player speed never exceeds role max speed", () => {
    const p = makePlayer({ role: "electrician" });
    const dt = 0.5;
    stepPlayerMovement(p, { moveX: 1, moveY: 1, aimAngle: 0.78, interact: false }, dt);
    const moved = Math.hypot(p.x - 800, p.y - 520);
    expect(moved).toBeCloseTo(getRoleSpec("electrician").moveSpeed * dt, 3);
  });

  it("applies fuse carry slowdown for Floodlight and preserves full speed for Electrician", () => {
    const fl = makePlayer({ role: "floodlight", carryingFuse: true });
    const el = makePlayer({ role: "electrician", carryingFuse: true });
    stepPlayerMovement(fl, { moveX: 1, moveY: 0, aimAngle: 0, interact: false }, 1);
    stepPlayerMovement(el, { moveX: 1, moveY: 0, aimAngle: 0, interact: false }, 1);
    expect(fl.x - 800).toBeCloseTo(
      getRoleSpec("floodlight").moveSpeed * getRoleSpec("floodlight").fuseCarrySpeedMultiplier,
      3,
    );
    expect(el.x - 800).toBeCloseTo(getRoleSpec("electrician").moveSpeed, 3);
  });

  it("blocks movement while stunned and slides cleanly along building edges", () => {
    const stunned = makePlayer({ stunTimerSec: 0.5 });
    stepPlayerMovement(stunned, { moveX: 1, moveY: 0, aimAngle: 0, interact: false }, 0.2);
    expect(stunned.x).toBe(800);
    expect(stunned.stunTimerSec).toBeCloseTo(0.3, 5);

    const block = DOWNTOWN_DISTRICT.obstacles[1]!; // Civic Hall (640..960, 120..260)
    const pushed = resolveCircleMap({ x: block.x + 100, y: block.y + block.h + 5 }, PLAYER_RADIUS);
    expect(pushed.y).toBeGreaterThanOrEqual(block.y + block.h + PLAYER_RADIUS - 0.01);
  });

  it("clamps players inside padded map boundaries", () => {
    const clamped = resolveCircleMap({ x: -100, y: 5000 }, PLAYER_RADIUS);
    expect(clamped.x).toBeGreaterThanOrEqual(PLAYER_RADIUS);
    expect(clamped.y).toBeLessThanOrEqual(DOWNTOWN_DISTRICT.height - PLAYER_RADIUS);
  });
});
