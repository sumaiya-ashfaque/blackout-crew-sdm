import type { GameState } from "./types.js";

export const BATTERY_BASE_DRAIN_PER_SEC = 0.24;
export const BATTERY_OFFLINE_SUB_DRAIN_PER_SEC = 0.1;
export const BATTERY_SURGE_MULTIPLIER = 1.65;
export const BATTERY_RESTORE_BONUS_PCT = 12;

export function computeBatteryDrainPerSec(
  offlineSubstations: number,
  stormSurgeActive: boolean,
): number {
  const base =
    BATTERY_BASE_DRAIN_PER_SEC +
    Math.max(0, offlineSubstations) * BATTERY_OFFLINE_SUB_DRAIN_PER_SEC;
  return stormSurgeActive ? base * BATTERY_SURGE_MULTIPLIER : base;
}

export function applyBatteryRecharge(state: GameState, restoredCount: number): void {
  if (restoredCount <= 0) return;
  state.batteryPct = Math.min(100, state.batteryPct + restoredCount * BATTERY_RESTORE_BONUS_PCT);
}

export function stepBatteryDrain(state: GameState, dt: number): void {
  const offlineCount = state.substations.filter((s) => s.status !== "restored").length;
  const drain = computeBatteryDrainPerSec(offlineCount, state.storm.activeSec > 0);
  state.batteryPct = Math.max(0, state.batteryPct - drain * dt);
}
