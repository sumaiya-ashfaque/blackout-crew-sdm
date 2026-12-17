import {
  FIXED_DT_SEC,
  createPlayingState,
  isPointWalkable,
  stepSimulation,
  type PlayerInput,
} from "@blackout-crew/shared";
import { describe, expect, it } from "vitest";
import { computeBotInput } from "./botController.js";

describe("full-round cooperative bot crew soak simulation", () => {
  it("completes all 5 substations and achieves victory deterministically using standard PlayerInputs only", () => {
    const state = createPlayingState(
      [
        { id: "b1", name: "Beacon-Bot", role: "floodlight", isBot: true, isHost: false },
        { id: "b2", name: "Spark-Bot", role: "electrician", isBot: true, isHost: false },
        { id: "b3", name: "Relay-Bot", role: "relay", isBot: true, isHost: false },
        { id: "b4", name: "Grid-Bot", role: "electrician", isBot: true, isHost: false },
      ],
      2026,
    );

    const maxTicks = 4000; // up to 200 simulated seconds
    for (let tick = 0; tick < maxTicks && state.phase === "playing"; tick++) {
      const inputs: Record<string, PlayerInput> = {};
      for (const p of Object.values(state.players)) {
        inputs[p.id] = computeBotInput(state, p.id);
      }
      stepSimulation(state, inputs, FIXED_DT_SEC);

      for (const p of Object.values(state.players)) {
        expect(Number.isFinite(p.x)).toBe(true);
        expect(Number.isFinite(p.y)).toBe(true);
        expect(isPointWalkable(p.x, p.y, p.radius - 2)).toBe(true);
      }
    }

    expect(state.phase).toBe("victory");
    expect(state.stats.substationsRestored).toBe(5);
    expect(state.stats.dualBreakersSynced).toBe(2);
    expect(state.stats.fusesInstalled).toBe(3);
  });
});
