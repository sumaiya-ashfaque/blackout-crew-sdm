import { describe, expect, it } from "vitest";
import { stepDualBreakers } from "./breakers.js";
import { createInitialSubstations } from "./map.js";
import {
  PLAYER_RADIUS,
  createDefaultStormState,
  createEmptyMatchStats,
  type GameState,
  type PlayerState,
} from "./types.js";

function makePlayer(
  id: string,
  x: number,
  y: number,
  role: PlayerState["role"] = "electrician",
): PlayerState {
  return {
    id,
    name: id,
    role,
    isBot: false,
    isHost: id === "p1",
    ready: true,
    connected: true,
    x,
    y,
    radius: PLAYER_RADIUS,
    aimAngle: 0,
    carryingFuse: false,
    stunTimerSec: 0,
    pingCooldownSec: 0,
    interactingSubstationId: null,
  };
}

function makeState(players: PlayerState[]): GameState {
  const playerMap: Record<string, PlayerState> = {};
  const stats = createEmptyMatchStats();
  for (const p of players) {
    playerMap[p.id] = p;
    stats.perPlayer[p.id] = {
      playerId: p.id,
      name: p.name,
      role: p.role,
      isBot: false,
      fusesDelivered: 0,
      wiringContribSec: 0,
      shadowsFrozenSec: 0,
      breakersSynced: 0,
    };
  }
  return {
    phase: "playing",
    seed: 1,
    tick: 0,
    elapsedSec: 0,
    batteryPct: 100,
    players: playerMap,
    substations: createInitialSubstations(),
    shadows: [],
    pings: [],
    storm: createDefaultStormState(),
    stats,
    nextEntitySeq: 1,
  };
}

describe("dual-breaker two-player synchronization rules", () => {
  it("does not progress when only one player holds Switch A", () => {
    const subs = createInitialSubstations();
    const dual = subs.find((s) => s.kind === "dual_breaker")!;
    const [padA] = dual.breakers!;
    const p1 = makePlayer("p1", padA.x, padA.y);
    const state = makeState([p1]);

    stepDualBreakers(state, { p1: { moveX: 0, moveY: 0, aimAngle: 0, interact: true } }, 1.5);
    const updated = state.substations.find((s) => s.id === dual.id)!;
    expect(updated.progress).toBe(0);
    expect(updated.breakers?.[0].heldByPlayerId).toBe("p1");
    expect(updated.breakers?.[1].heldByPlayerId).toBeNull();
  });

  it("completes synchronization when two distinct players hold A and B simultaneously and decays on release", () => {
    const subs = createInitialSubstations();
    const dual = subs.find((s) => s.kind === "dual_breaker")!;
    const [padA, padB] = dual.breakers!;
    const p1 = makePlayer("p1", padA.x, padA.y, "floodlight");
    const p2 = makePlayer("p2", padB.x, padB.y, "relay");
    const state = makeState([p1, p2]);

    // Hold together for 1s
    stepDualBreakers(
      state,
      {
        p1: { moveX: 0, moveY: 0, aimAngle: 0, interact: true },
        p2: { moveX: 0, moveY: 0, aimAngle: 0, interact: true },
      },
      1,
    );
    const mid = state.substations.find((s) => s.id === dual.id)!;
    expect(mid.progress).toBeGreaterThan(40); // Relay boosts sync speed

    // Release one switch -> progress decays
    const beforeDecay = mid.progress;
    stepDualBreakers(
      state,
      {
        p1: { moveX: 0, moveY: 0, aimAngle: 0, interact: true },
        p2: { moveX: 0, moveY: 0, aimAngle: 0, interact: false },
      },
      0.5,
    );
    expect(mid.progress).toBeLessThan(beforeDecay);

    // Hold both until locked
    const restored = stepDualBreakers(
      state,
      {
        p1: { moveX: 0, moveY: 0, aimAngle: 0, interact: true },
        p2: { moveX: 0, moveY: 0, aimAngle: 0, interact: true },
      },
      2.5,
    );
    expect(restored).toEqual([dual.id]);
    expect(mid.status).toBe("restored");
    expect(state.stats.dualBreakersSynced).toBe(1);
    expect(state.stats.perPlayer.p1?.breakersSynced).toBe(1);
    expect(state.stats.perPlayer.p2?.breakersSynced).toBe(1);
  });
});
