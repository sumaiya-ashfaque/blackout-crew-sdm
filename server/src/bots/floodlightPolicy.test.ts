import { createPlayingState } from "@blackout-crew/shared";
import { describe, expect, it } from "vitest";
import { computeFloodlightBotInput } from "./floodlightPolicy.js";

describe("Floodlight bot policy", () => {
  it("aims its floodlight beam directly toward a shadow threatening a teammate", () => {
    const state = createPlayingState(
      [
        { id: "h1", name: "Ada", role: "electrician", isBot: false, isHost: true },
        { id: "b1", name: "Beacon-Bot", role: "floodlight", isBot: true, isHost: false },
      ],
      10,
    );

    const mate = state.players.h1!;
    const bot = state.players.b1!;
    mate.x = 750;
    mate.y = 520;
    mate.interactingSubstationId = "sub-1";
    bot.x = 700;
    bot.y = 520;
    state.shadows[0]!.x = 880;
    state.shadows[0]!.y = 520;

    const input = computeFloodlightBotInput(state, bot);
    expect(input.aimAngle).toBeCloseTo(0, 2);
    expect(Math.hypot(input.moveX, input.moveY)).toBeLessThanOrEqual(1.001);
  });
});
