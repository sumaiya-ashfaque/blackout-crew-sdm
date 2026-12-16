import { describe, expect, it } from "vitest";
import {
  DOWNTOWN_DISTRICT,
  FIXED_DT_SEC,
  GAME_ID,
  GAME_TITLE,
  MAX_PLAYERS,
  MIN_PLAYERS,
  TICK_RATE_HZ,
  buildMissionSummary,
  createPlayingState,
  generateRoomCode,
  pickComplementaryRole,
  sanitizePlayerInput,
  stepSimulation,
} from "./index.js";

describe("@blackout-crew/shared public barrel exports", () => {
  it("exports expected game identity and fixed-timestep constants", () => {
    expect(GAME_ID).toBe("blackout-crew");
    expect(GAME_TITLE).toBe("Blackout Crew");
    expect(MIN_PLAYERS).toBe(2);
    expect(MAX_PLAYERS).toBe(4);
    expect(TICK_RATE_HZ).toBe(20);
    expect(FIXED_DT_SEC).toBeCloseTo(0.05, 6);
  });

  it("re-exports map, roles, validation, room codes, simulation, and stats cleanly", () => {
    expect(DOWNTOWN_DISTRICT.obstacles.length).toBeGreaterThan(0);
    expect(pickComplementaryRole(["floodlight"])).toBe("electrician");
    expect(generateRoomCode()).toHaveLength(6);
    expect(sanitizePlayerInput({ moveX: 2 }).moveX).toBe(1);

    const st = createPlayingState([
      { id: "a", name: "Ada", role: "floodlight", isBot: false, isHost: true },
      { id: "b", name: "Ben", role: "electrician", isBot: true, isHost: false },
    ]);
    stepSimulation(st, {}, FIXED_DT_SEC);
    expect(st.tick).toBe(1);
    expect(buildMissionSummary(st).totalSubstations).toBe(5);
  });
});
