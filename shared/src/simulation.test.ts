import { describe, expect, it } from "vitest";
import { FUSE_DEPOTS } from "./map.js";
import { createPlayingState, stepSimulation } from "./simulation.js";

describe("full deterministic Blackout Crew simulation", () => {
  it("loses cleanly with defeat when the crew sits idle until backup battery drains", () => {
    const state = createPlayingState(
      [
        { id: "p1", name: "Ada", role: "floodlight", isBot: false, isHost: true },
        { id: "p2", name: "Ben", role: "electrician", isBot: false, isHost: false },
      ],
      42,
    );

    for (let i = 0; i < 4000 && state.phase === "playing"; i++) {
      stepSimulation(state, {}, 0.05);
    }

    expect(state.phase).toBe("defeat");
    expect(state.batteryPct).toBe(0);
    expect(state.elapsedSec).toBeGreaterThan(60);
    expect(state.elapsedSec).toBeLessThan(220);
  });

  it("wins cleanly when a cooperative 2-player crew restores all 5 substations", () => {
    const state = createPlayingState(
      [
        { id: "p1", name: "Ada", role: "floodlight", isBot: false, isHost: true },
        { id: "p2", name: "Ben", role: "electrician", isBot: false, isHost: false },
      ],
      77,
    );

    // Clear shadows away for deterministic cooperative objective test
    state.shadows = [];
    const p1 = state.players.p1!;
    const p2 = state.players.p2!;
    const depot = FUSE_DEPOTS[0]!;

    // Restore the 3 standard substations (fuse pickup + install + wire)
    for (const sub of state.substations.filter((s) => s.kind === "standard")) {
      p2.x = depot.x;
      p2.y = depot.y;
      stepSimulation(state, { p2: { moveX: 0, moveY: 0, aimAngle: 0, interact: true } }, 0.05);
      expect(p2.carryingFuse).toBe(true);

      p2.x = sub.x;
      p2.y = sub.y;
      stepSimulation(state, { p2: { moveX: 0, moveY: 0, aimAngle: 0, interact: true } }, 0.05);
      expect(sub.status).toBe("needs_wiring");

      for (let t = 0; t < 80 && sub.status !== "restored"; t++) {
        state.shadows = [];
        stepSimulation(state, { p2: { moveX: 0, moveY: 0, aimAngle: 0, interact: true } }, 0.05);
      }
      expect(sub.status).toBe("restored");
    }

    // Restore the 2 dual-breaker substations cooperatively with p1 on A and p2 on B
    for (const sub of state.substations.filter((s) => s.kind === "dual_breaker")) {
      const [padA, padB] = sub.breakers!;
      p1.x = padA.x;
      p1.y = padA.y;
      p2.x = padB.x;
      p2.y = padB.y;
      for (let t = 0; t < 70 && sub.status !== "restored"; t++) {
        state.shadows = [];
        stepSimulation(
          state,
          {
            p1: { moveX: 0, moveY: 0, aimAngle: 0, interact: true },
            p2: { moveX: 0, moveY: 0, aimAngle: 0, interact: true },
          },
          0.05,
        );
      }
      expect(sub.status).toBe("restored");
    }

    expect(state.phase).toBe("victory");
    expect(state.stats.substationsRestored).toBe(5);
    expect(state.stats.dualBreakersSynced).toBe(2);
    expect(state.stats.fusesInstalled).toBe(3);
  });
});
