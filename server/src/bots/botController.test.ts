import { createPlayingState, stepSimulation } from "@blackout-crew/shared";
import { describe, expect, it } from "vitest";
import { computeBotInput } from "./botController.js";

describe("BotController cooperative overrides and parity", () => {
  it("pairs a bot with a human player holding Switch A to complete a dual-breaker substation", () => {
    const state = createPlayingState(
      [
        { id: "h1", name: "Ada", role: "floodlight", isBot: false, isHost: true },
        { id: "b1", name: "Spark-Bot", role: "electrician", isBot: true, isHost: false },
      ],
      20,
    );
    state.shadows = [];

    const dual = state.substations.find((s) => s.kind === "dual_breaker")!;
    const [padA, padB] = dual.breakers!;
    state.players.h1!.x = padA.x;
    state.players.h1!.y = padA.y;
    state.players.b1!.x = padB.x + 80;
    state.players.b1!.y = padB.y;

    for (let t = 0; t < 120 && dual.status !== "restored"; t++) {
      state.shadows = [];
      const botInput = computeBotInput(state, "b1");
      stepSimulation(
        state,
        {
          h1: { moveX: 0, moveY: 0, aimAngle: 0, interact: true },
          b1: botInput,
        },
        0.05,
      );
    }

    expect(dual.status).toBe("restored");
    expect(state.stats.dualBreakersSynced).toBe(1);
  });

  it("responds to a teammate need_light ping by moving Floodlight bot toward the ping", () => {
    const state = createPlayingState(
      [
        { id: "h1", name: "Ada", role: "electrician", isBot: false, isHost: true },
        { id: "b1", name: "Beacon-Bot", role: "floodlight", isBot: true, isHost: false },
      ],
      21,
    );
    state.players.b1!.x = 500;
    state.players.b1!.y = 520;
    state.pings.push({
      id: "ping-1",
      playerId: "h1",
      playerName: "Ada",
      kind: "need_light",
      x: 1050,
      y: 520,
      ttlSec: 5,
    });

    const input = computeBotInput(state, "b1");
    expect(input.moveX).toBeGreaterThan(0.5);
  });

  it("never mutates GameState directly when computing bot inputs", () => {
    const state = createPlayingState(
      [
        { id: "h1", name: "Ada", role: "floodlight", isBot: false, isHost: true },
        { id: "b1", name: "Spark-Bot", role: "electrician", isBot: true, isHost: false },
      ],
      22,
    );
    const snapshotBefore = JSON.stringify(state);
    const input = computeBotInput(state, "b1");
    const snapshotAfter = JSON.stringify(state);
    expect(snapshotAfter).toBe(snapshotBefore);
    expect(Number.isFinite(input.moveX)).toBe(true);
    expect(Number.isFinite(input.moveY)).toBe(true);
    expect(Number.isFinite(input.aimAngle)).toBe(true);
  });
});
