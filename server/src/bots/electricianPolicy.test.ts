import { FUSE_DEPOTS, createPlayingState } from "@blackout-crew/shared";
import { describe, expect, it } from "vitest";
import { computeElectricianBotInput } from "./electricianPolicy.js";

describe("Electrician bot policy", () => {
  it("picks up a fuse at depot, delivers to blown substation, and wires when ready", () => {
    const state = createPlayingState(
      [
        { id: "h1", name: "Ada", role: "floodlight", isBot: false, isHost: true },
        { id: "b1", name: "Spark-Bot", role: "electrician", isBot: true, isHost: false },
      ],
      11,
    );

    const bot = state.players.b1!;
    const depot = FUSE_DEPOTS[0]!;
    bot.x = depot.x;
    bot.y = depot.y;
    const pickup = computeElectricianBotInput(state, bot);
    expect(pickup.interact).toBe(true);

    // Carrying fuse near blown substation -> interact to install
    bot.carryingFuse = true;
    const blown = state.substations.find((s) => s.kind === "standard" && s.status === "blown")!;
    bot.x = blown.x;
    bot.y = blown.y;
    const install = computeElectricianBotInput(state, bot);
    expect(install.interact).toBe(true);

    // Needs wiring -> interact to repair
    bot.carryingFuse = false;
    blown.status = "needs_wiring";
    const wire = computeElectricianBotInput(state, bot);
    expect(wire.interact).toBe(true);
  });
});
