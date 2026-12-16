import { describe, expect, it } from "vitest";
import {
  MAX_SHADOWS_CAP,
  SURGE_DURATION_SEC,
  SURGE_WARNING_SEC,
  stepStormDirector,
  targetShadowCount,
} from "./director.js";
import { createInitialSubstations } from "./map.js";
import { createRng } from "./rng.js";
import { createDefaultStormState, createEmptyMatchStats, type GameState } from "./types.js";

function makeState(): GameState {
  return {
    phase: "playing",
    seed: 123,
    tick: 0,
    elapsedSec: 0,
    batteryPct: 100,
    players: {},
    substations: createInitialSubstations(),
    shadows: [],
    pings: [],
    storm: { ...createDefaultStormState(), nextSurgeInSec: 1 },
    stats: createEmptyMatchStats(),
    nextEntitySeq: 1,
  };
}

describe("storm surge director pacing", () => {
  it("caps shadow population cleanly across crew sizes and surge counts", () => {
    expect(targetShadowCount(2, 0)).toBe(2);
    expect(targetShadowCount(4, 0)).toBe(3);
    expect(targetShadowCount(4, 10)).toBe(MAX_SHADOWS_CAP);
  });

  it("progresses deterministically through warning -> active surge -> cooldown", () => {
    const state = makeState();
    const rng = createRng(99);

    stepStormDirector(state, rng, 1.0);
    expect(state.storm.warningSec).toBe(SURGE_WARNING_SEC);
    expect(state.shadows.length).toBeGreaterThanOrEqual(2);

    const startRes = stepStormDirector(state, rng, SURGE_WARNING_SEC);
    expect(startRes.surgeStarted).toBe(true);
    expect(state.storm.activeSec).toBe(SURGE_DURATION_SEC);
    expect(state.storm.surgeCount).toBe(1);

    const endRes = stepStormDirector(state, rng, SURGE_DURATION_SEC);
    expect(endRes.surgeEnded).toBe(true);
    expect(state.storm.activeSec).toBe(0);
    expect(state.stats.stormSurgesSurvived).toBe(1);
  });
});
