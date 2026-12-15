import { describe, expect, it } from "vitest";
import {
  PING_KINDS,
  PLAYER_RADIUS,
  ROLES,
  SHADOW_RADIUS,
  createDefaultStormState,
  createEmptyMatchStats,
  createIdleInput,
} from "./types.js";

describe("shared protocol types and factories", () => {
  it("exposes all cooperative roles and ping categories", () => {
    expect(ROLES).toEqual(["floodlight", "electrician", "relay"]);
    expect(PING_KINDS).toEqual(["need_light", "hold_breaker", "fuse_here", "danger"]);
    expect(PLAYER_RADIUS).toBeGreaterThan(0);
    expect(SHADOW_RADIUS).toBeGreaterThan(0);
  });

  it("creates neutral idle inputs with optional aim angle", () => {
    const idle = createIdleInput(1.25);
    expect(idle).toEqual({
      moveX: 0,
      moveY: 0,
      aimAngle: 1.25,
      interact: false,
      ping: null,
    });
  });

  it("creates clean default storm state and match stats", () => {
    const storm = createDefaultStormState();
    expect(storm.activeSec).toBe(0);
    expect(storm.warningSec).toBe(0);
    expect(storm.nextSurgeInSec).toBeGreaterThan(0);

    const stats = createEmptyMatchStats();
    expect(stats.substationsRestored).toBe(0);
    expect(stats.perPlayer).toEqual({});
  });
});
