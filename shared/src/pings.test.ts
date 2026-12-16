import { describe, expect, it } from "vitest";
import { createInitialSubstations } from "./map.js";
import { PING_COOLDOWN_SEC, PING_TTL_SEC, inferContextPingKind, stepPings } from "./pings.js";
import {
  PLAYER_RADIUS,
  createDefaultStormState,
  createEmptyMatchStats,
  type GameState,
  type PlayerState,
} from "./types.js";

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

function makeState(player: PlayerState): GameState {
  return {
    phase: "playing",
    seed: 1,
    tick: 0,
    elapsedSec: 0,
    batteryPct: 100,
    players: { [player.id]: player },
    substations: createInitialSubstations(),
    shadows: [],
    pings: [],
    storm: createDefaultStormState(),
    stats: createEmptyMatchStats(),
    nextEntitySeq: 1,
  };
}

describe("contextual team ping rules", () => {
  it("infers hold_breaker near an offline dual-breaker substation", () => {
    const subs = createInitialSubstations();
    const dual = subs.find((s) => s.kind === "dual_breaker")!;
    const player = makePlayer({ x: dual.x, y: dual.y });
    const state = makeState(player);
    expect(inferContextPingKind(state, player)).toBe("hold_breaker");
  });

  it("enforces per-player ping cooldown and expires pings after TTL", () => {
    const player = makePlayer();
    const state = makeState(player);

    stepPings(
      state,
      { p1: { moveX: 0, moveY: 0, aimAngle: 0, interact: false, ping: "danger" } },
      0.1,
    );
    expect(state.pings).toHaveLength(1);
    expect(state.pings[0]?.kind).toBe("danger");
    expect(player.pingCooldownSec).toBeCloseTo(PING_COOLDOWN_SEC, 4);

    // Immediate second ping is ignored during cooldown
    stepPings(
      state,
      { p1: { moveX: 0, moveY: 0, aimAngle: 0, interact: false, ping: "fuse_here" } },
      0.1,
    );
    expect(state.pings).toHaveLength(1);

    // Advance past TTL -> expired ping is pruned
    stepPings(
      state,
      { p1: { moveX: 0, moveY: 0, aimAngle: 0, interact: false, ping: null } },
      PING_TTL_SEC + 0.5,
    );
    expect(state.pings).toHaveLength(0);
  });
});
