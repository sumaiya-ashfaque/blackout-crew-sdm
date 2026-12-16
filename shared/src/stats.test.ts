import { describe, expect, it } from "vitest";
import { createInitialSubstations } from "./map.js";
import { buildMissionSummary, computeMissionGrade, ensurePlayerStats } from "./stats.js";
import {
  PLAYER_RADIUS,
  createDefaultStormState,
  createEmptyMatchStats,
  type GameState,
  type PlayerState,
} from "./types.js";

describe("mission telemetry and grading", () => {
  it("computes mission grades cleanly from victory, remaining battery, and speed", () => {
    expect(computeMissionGrade(false, 80, 50)).toBe("F");
    expect(computeMissionGrade(true, 68, 120)).toBe("S");
    expect(computeMissionGrade(true, 45, 190)).toBe("A");
    expect(computeMissionGrade(true, 20, 200)).toBe("B");
    expect(computeMissionGrade(true, 5, 220)).toBe("C");
  });

  it("initializes per-player telemetry entries and builds rounded mission summaries", () => {
    const player: PlayerState = {
      id: "p1",
      name: "Sam",
      role: "floodlight",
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
    };
    const stats = createEmptyMatchStats();
    const ps = ensurePlayerStats(stats, player);
    ps.shadowsFrozenSec = 14.26;
    stats.shadowsFrozenSec = 14.26;

    const subs = createInitialSubstations();
    for (const s of subs) s.status = "restored";

    const state: GameState = {
      phase: "victory",
      seed: 1,
      tick: 2400,
      elapsedSec: 120.04,
      batteryPct: 64.44,
      players: { p1: player },
      substations: subs,
      shadows: [],
      pings: [],
      storm: createDefaultStormState(),
      stats,
      nextEntitySeq: 1,
    };

    const summary = buildMissionSummary(state);
    expect(summary.won).toBe(true);
    expect(summary.grade).toBe("S");
    expect(summary.substationsRestored).toBe(5);
    expect(summary.batteryPct).toBe(64.4);
    expect(summary.crew).toHaveLength(1);
  });
});
