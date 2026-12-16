import { DOWNTOWN_DISTRICT, type DistrictMap } from "./map.js";
import type { SeededRng } from "./rng.js";
import { spawnShadow } from "./shadows.js";
import type { GameState } from "./types.js";

export const SURGE_INTERVAL_SEC = 40;
export const SURGE_WARNING_SEC = 6;
export const SURGE_DURATION_SEC = 10;
export const MAX_SHADOWS_CAP = 5;

export function targetShadowCount(crewSize: number, surgeCount: number): number {
  const base = Math.max(2, Math.min(3, crewSize));
  return Math.min(MAX_SHADOWS_CAP, base + Math.floor(surgeCount / 2));
}

export function stepStormDirector(
  state: GameState,
  rng: SeededRng,
  dt: number,
  map: DistrictMap = DOWNTOWN_DISTRICT,
): { surgeStarted: boolean; surgeEnded: boolean } {
  const crewSize = Math.max(1, Object.keys(state.players).length);
  const desiredShadows = targetShadowCount(crewSize, state.storm.surgeCount);
  while (state.shadows.length < desiredShadows) {
    spawnShadow(state, rng, map);
  }

  let surgeStarted = false;
  let surgeEnded = false;

  if (state.storm.activeSec > 0) {
    state.storm.activeSec = Math.max(0, state.storm.activeSec - dt);
    if (state.storm.activeSec === 0) {
      state.stats.stormSurgesSurvived += 1;
      state.storm.nextSurgeInSec = SURGE_INTERVAL_SEC;
      surgeEnded = true;
    }
    return { surgeStarted, surgeEnded };
  }

  if (state.storm.warningSec > 0) {
    state.storm.warningSec = Math.max(0, state.storm.warningSec - dt);
    if (state.storm.warningSec === 0) {
      state.storm.activeSec = SURGE_DURATION_SEC;
      state.storm.surgeCount += 1;
      surgeStarted = true;
      const newCap = targetShadowCount(crewSize, state.storm.surgeCount);
      if (state.shadows.length < newCap) {
        spawnShadow(state, rng, map);
      }
    }
    return { surgeStarted, surgeEnded };
  }

  state.storm.nextSurgeInSec = Math.max(0, state.storm.nextSurgeInSec - dt);
  if (state.storm.nextSurgeInSec === 0) {
    state.storm.warningSec = SURGE_WARNING_SEC;
  }

  return { surgeStarted, surgeEnded };
}
