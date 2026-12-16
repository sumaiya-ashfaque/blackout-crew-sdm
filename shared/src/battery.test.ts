import { describe, expect, it } from "vitest";
import {
  BATTERY_RESTORE_BONUS_PCT,
  applyBatteryRecharge,
  computeBatteryDrainPerSec,
  stepBatteryDrain,
} from "./battery.js";
import { createInitialSubstations } from "./map.js";
import { createDefaultStormState, createEmptyMatchStats, type GameState } from "./types.js";

function makeState(batteryPct = 100): GameState {
  return {
    phase: "playing",
    seed: 1,
    tick: 0,
    elapsedSec: 0,
    batteryPct,
    players: {},
    substations: createInitialSubstations(),
    shadows: [],
    pings: [],
    storm: createDefaultStormState(),
    stats: createEmptyMatchStats(),
    nextEntitySeq: 1,
  };
}

describe("city backup battery drain and recharge rules", () => {
  it("scales drain with offline substations and multiplies during active storm surges", () => {
    const calm5 = computeBatteryDrainPerSec(5, false);
    const calm2 = computeBatteryDrainPerSec(2, false);
    const surge5 = computeBatteryDrainPerSec(5, true);

    expect(calm5).toBeGreaterThan(calm2);
    expect(surge5).toBeGreaterThan(calm5);
  });

  it("clamps recharge to 100% and clamps drain to 0%", () => {
    const state = makeState(95);
    applyBatteryRecharge(state, 2);
    expect(state.batteryPct).toBe(100);

    const low = makeState(50);
    applyBatteryRecharge(low, 1);
    expect(low.batteryPct).toBe(50 + BATTERY_RESTORE_BONUS_PCT);

    const almostDead = makeState(0.2);
    stepBatteryDrain(almostDead, 5);
    expect(almostDead.batteryPct).toBe(0);
  });
});
