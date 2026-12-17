import { createPlayingState } from "@blackout-crew/shared";
import { describe, expect, it } from "vitest";
import { computeRelayBotInput } from "./relayPolicy.js";

describe("Relay Tech bot policy", () => {
  it("moves to and holds paired Switch B when a teammate holds Switch A", () => {
    const state = createPlayingState(
      [
        { id: "h1", name: "Ada", role: "floodlight", isBot: false, isHost: true },
        { id: "b1", name: "Relay-Bot", role: "relay", isBot: true, isHost: false },
      ],
      12,
    );

    const dual = state.substations.find((s) => s.kind === "dual_breaker")!;
    const [padA, padB] = dual.breakers!;
    padA.heldByPlayerId = "h1";

    const bot = state.players.b1!;
    bot.x = padB.x;
    bot.y = padB.y;
    const input = computeRelayBotInput(state, bot);
    expect(input.interact).toBe(true);
  });
});
