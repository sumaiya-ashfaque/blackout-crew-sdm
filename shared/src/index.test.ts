import { describe, expect, it } from "vitest";
import {
  FIXED_DT_SEC,
  GAME_ID,
  GAME_TITLE,
  MAX_PLAYERS,
  MIN_PLAYERS,
  TICK_RATE_HZ,
} from "./index.js";

describe("@blackout-crew/shared workspace constants", () => {
  it("exports expected game identity and crew size limits", () => {
    expect(GAME_ID).toBe("blackout-crew");
    expect(GAME_TITLE).toBe("Blackout Crew");
    expect(MIN_PLAYERS).toBe(2);
    expect(MAX_PLAYERS).toBe(4);
  });

  it("exports consistent fixed simulation timestep constants", () => {
    expect(TICK_RATE_HZ).toBe(20);
    expect(FIXED_DT_SEC).toBeCloseTo(0.05, 6);
  });
});
