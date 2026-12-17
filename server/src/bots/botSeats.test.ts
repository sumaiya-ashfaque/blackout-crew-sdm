import { MAX_PLAYERS, PLAYER_RADIUS, type PlayerState } from "@blackout-crew/shared";
import { describe, expect, it } from "vitest";
import { createBotPlayer, findRemovableBotId } from "./botSeats.js";

function human(id: string, role: PlayerState["role"]): PlayerState {
  return {
    id,
    name: id,
    role,
    isBot: false,
    isHost: true,
    ready: true,
    connected: true,
    x: 800,
    y: 520,
    radius: PLAYER_RADIUS,
    aimAngle: 0,
    carryingFuse: false,
    stunTimerSec: 0,
    pingCooldownSec: 0,
    interactingSubstationId: null,
  };
}

describe("bot lobby seat management", () => {
  it("fills empty seats with complementary roles up to MAX_PLAYERS and removes bots cleanly", () => {
    const players: Record<string, PlayerState> = {
      h1: human("h1", "electrician"),
    };

    const bot1 = createBotPlayer(players, 1)!;
    expect(bot1.isBot).toBe(true);
    expect(bot1.role).toBe("floodlight"); // complements electrician
    players[bot1.id] = bot1;

    const bot2 = createBotPlayer(players, 2)!;
    expect(bot2.role).toBe("relay");
    players[bot2.id] = bot2;

    const bot3 = createBotPlayer(players, 3)!;
    players[bot3.id] = bot3;
    expect(Object.keys(players)).toHaveLength(MAX_PLAYERS);

    // Cannot exceed MAX_PLAYERS
    expect(createBotPlayer(players, 4)).toBeNull();

    // Remove bot ignores human IDs and removes latest bot by default
    expect(findRemovableBotId(players, "h1")).toBeNull();
    expect(findRemovableBotId(players)).toBe(bot3.id);
    expect(findRemovableBotId(players, bot1.id)).toBe(bot1.id);
  });
});
