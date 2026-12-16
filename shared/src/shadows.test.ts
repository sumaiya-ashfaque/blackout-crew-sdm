import { describe, expect, it } from "vitest";
import { createInitialSubstations } from "./map.js";
import { createRng } from "./rng.js";
import { SHADOW_STUN_SEC, spawnShadow, stepShadows } from "./shadows.js";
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

describe("shadow anomaly stalking, freezing, and stun rules", () => {
  it("freezes shadows caught in a Floodlight beam and credits freeze telemetry", () => {
    const fl = makePlayer("p1", { role: "floodlight", x: 600, y: 520, aimAngle: 0 });
    const state = makeState([fl]);
    const sh = spawnShadow(state, createRng(7));
    sh.x = 760;
    sh.y = 520;

    stepShadows(state, 0.5);
    expect(sh.frozen).toBe(true);
    expect(sh.frozenByPlayerId).toBe("p1");
    expect(sh.x).toBe(760);
    expect(state.stats.shadowsFrozenSec).toBeCloseTo(0.5, 4);
    expect(state.stats.perPlayer.p1?.shadowsFrozenSec).toBeCloseTo(0.5, 4);
  });

  it("stalks unguarded players, stuns them on contact, and interrupts wiring", () => {
    const el = makePlayer("p1", {
      role: "electrician",
      x: 520,
      y: 210,
      interactingSubstationId: "sub-1",
    });
    const state = makeState([el]);
    state.substations[0]!.status = "needs_wiring";
    state.substations[0]!.progress = 50;

    const sh = spawnShadow(state, createRng(9));
    sh.x = 550;
    sh.y = 210;

    const res = stepShadows(state, 0.1);
    expect(sh.frozen).toBe(false);
    expect(res.stunnedPlayerIds).toEqual(["p1"]);
    expect(el.stunTimerSec).toBeCloseTo(SHADOW_STUN_SEC, 4);
    expect(state.substations[0]!.progress).toBeLessThan(50);
  });
});
