import { describe, expect, it } from "vitest";
import { createInitialSubstations } from "./map.js";
import { evaluateRoundOutcome } from "./round.js";
import { createDefaultStormState, createEmptyMatchStats, type GameState } from "./types.js";

function makeState(overrides: Partial<GameState> = {}): GameState {
  return {
    phase: "playing",
    seed: 1,
    tick: 100,
    elapsedSec: 45,
    batteryPct: 72,
    players: {},
    substations: createInitialSubstations(),
    shadows: [],
    pings: [],
    storm: createDefaultStormState(),
    stats: createEmptyMatchStats(),
    nextEntitySeq: 1,
    ...overrides,
  };
}

describe("round win/lose evaluation rules", () => {
  it("transitions to victory when all 5 substations are restored", () => {
    const subs = createInitialSubstations();
    for (const s of subs) {
      s.status = "restored";
      s.progress = 100;
    }
    const state = makeState({ substations: subs, batteryPct: 62 });
    const res = evaluateRoundOutcome(state);
    expect(res.ended).toBe(true);
    expect(res.phase).toBe("victory");
    expect(res.summary?.won).toBe(true);
    expect(res.summary?.grade).toBe("S");
  });

  it("transitions to defeat when backup battery hits 0%", () => {
    const state = makeState({ batteryPct: 0 });
    const res = evaluateRoundOutcome(state);
    expect(res.ended).toBe(true);
    expect(res.phase).toBe("defeat");
    expect(res.summary?.won).toBe(false);
    expect(res.summary?.grade).toBe("F");
  });

  it("keeps playing while substations remain offline and battery is positive", () => {
    const state = makeState({ batteryPct: 50 });
    const res = evaluateRoundOutcome(state);
    expect(res.ended).toBe(false);
    expect(res.phase).toBe("playing");
    expect(res.summary).toBeNull();
  });
});
