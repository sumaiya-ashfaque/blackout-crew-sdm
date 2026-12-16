import { describe, expect, it } from "vitest";
import { stepFuseInteractions, tryInstallFuse, tryPickupFuse } from "./fuses.js";
import { FUSE_DEPOTS, createInitialSubstations } from "./map.js";
import {
  PLAYER_RADIUS,
  createDefaultStormState,
  createEmptyMatchStats,
  type GameState,
  type PlayerState,
} from "./types.js";

function makeState(player: PlayerState): GameState {
  const stats = createEmptyMatchStats();
  stats.perPlayer[player.id] = {
    playerId: player.id,
    name: player.name,
    role: player.role,
    isBot: player.isBot,
    fusesDelivered: 0,
    wiringContribSec: 0,
    shadowsFrozenSec: 0,
    breakersSynced: 0,
  };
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
    stats,
    nextEntitySeq: 1,
  };
}

function makePlayer(overrides: Partial<PlayerState> = {}): PlayerState {
  return {
    id: "p1",
    name: "Lineman",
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

describe("fuse depot pickup and substation installation", () => {
  it("allows picking up a fuse near a depot and rejects pickups far away or when already carrying", () => {
    const far = makePlayer({ x: 800, y: 520 });
    expect(tryPickupFuse(far)).toBe(false);

    const depot = FUSE_DEPOTS[0]!;
    const near = makePlayer({ x: depot.x + 10, y: depot.y });
    expect(tryPickupFuse(near)).toBe(true);
    expect(near.carryingFuse).toBe(true);
    expect(tryPickupFuse(near)).toBe(false);
  });

  it("installs a carried fuse into a blown standard substation and updates stats", () => {
    const subs = createInitialSubstations();
    const blownSub = subs.find((s) => s.kind === "standard" && s.status === "blown")!;
    const player = makePlayer({ x: blownSub.x + 15, y: blownSub.y, carryingFuse: true });
    const state = makeState(player);

    const installedId = tryInstallFuse(state, player);
    expect(installedId).toBe(blownSub.id);
    expect(player.carryingFuse).toBe(false);
    expect(state.substations.find((s) => s.id === blownSub.id)?.status).toBe("needs_wiring");
    expect(state.stats.fusesInstalled).toBe(1);
    expect(state.stats.perPlayer[player.id]?.fusesDelivered).toBe(1);
  });

  it("processes pickup and installation through stepFuseInteractions only when interact is held", () => {
    const depot = FUSE_DEPOTS[0]!;
    const player = makePlayer({ x: depot.x, y: depot.y });
    const state = makeState(player);

    const noInteract = stepFuseInteractions(state, {
      p1: { moveX: 0, moveY: 0, aimAngle: 0, interact: false },
    });
    expect(noInteract.pickedUp).toEqual([]);

    const picked = stepFuseInteractions(state, {
      p1: { moveX: 0, moveY: 0, aimAngle: 0, interact: true },
    });
    expect(picked.pickedUp).toEqual(["p1"]);
    expect(player.carryingFuse).toBe(true);
  });
});
