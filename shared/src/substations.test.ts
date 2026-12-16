import { describe, expect, it } from "vitest";
import { createInitialSubstations } from "./map.js";
import { interruptPlayerWiring, stepSubstationWiring } from "./substations.js";
import {
  PLAYER_RADIUS,
  createDefaultStormState,
  createEmptyMatchStats,
  type GameState,
  type PlayerState,
} from "./types.js";

function makePlayer(id: string, overrides: Partial<PlayerState> = {}): PlayerState {
  return {
    id,
    name: id,
    role: "electrician",
    isBot: false,
    isHost: id === "p1",
    ready: true,
    connected: true,
    x: 520,
    y: 210,
    radius: PLAYER_RADIUS,
    aimAngle: 0,
    carryingFuse: false,
    stunTimerSec: 0,
    pingCooldownSec: 0,
    interactingSubstationId: null,
    ...overrides,
  };
}

function makeState(players: PlayerState[]): GameState {
  const subs = createInitialSubstations();
  subs[0]!.status = "needs_wiring";
  const playerMap: Record<string, PlayerState> = {};
  const stats = createEmptyMatchStats();
  for (const p of players) {
    playerMap[p.id] = p;
    stats.perPlayer[p.id] = {
      playerId: p.id,
      name: p.name,
      role: p.role,
      isBot: p.isBot,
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
    substations: subs,
    shadows: [],
    pings: [],
    storm: createDefaultStormState(),
    stats,
    nextEntitySeq: 1,
  };
}

describe("substation wiring and restoration rules", () => {
  it("advances progress faster for Electrician than Floodlight and restores at 100%", () => {
    const el = makePlayer("p1", { role: "electrician" });
    const fl = makePlayer("p2", { role: "floodlight" });

    const stEl = makeState([el]);
    const stFl = makeState([fl]);
    stepSubstationWiring(stEl, { p1: { moveX: 0, moveY: 0, aimAngle: 0, interact: true } }, 1);
    stepSubstationWiring(stFl, { p2: { moveX: 0, moveY: 0, aimAngle: 0, interact: true } }, 1);

    expect(stEl.substations[0]!.progress).toBeGreaterThan(stFl.substations[0]!.progress);

    const restored = stepSubstationWiring(
      stEl,
      { p1: { moveX: 0, moveY: 0, aimAngle: 0, interact: true } },
      4,
    );
    expect(restored).toEqual(["sub-1"]);
    expect(stEl.substations[0]!.status).toBe("restored");
    expect(stEl.stats.substationsRestored).toBe(1);
  });

  it("applies Relay Tech proximity aura bonus and handles shadow wiring interruption", () => {
    const el = makePlayer("p1", { role: "electrician" });
    const relay = makePlayer("p2", { role: "relay", x: 560, y: 210 });
    const state = makeState([el, relay]);

    stepSubstationWiring(
      state,
      {
        p1: { moveX: 0, moveY: 0, aimAngle: 0, interact: true },
        p2: { moveX: 0, moveY: 0, aimAngle: 0, interact: false },
      },
      1,
    );
    // Electrician 28 + Relay aura 8 = 36
    expect(state.substations[0]!.progress).toBeCloseTo(36, 3);
    expect(el.interactingSubstationId).toBe("sub-1");

    interruptPlayerWiring(state, el);
    expect(state.substations[0]!.progress).toBeCloseTo(22, 3);
    expect(el.interactingSubstationId).toBeNull();
  });
});
