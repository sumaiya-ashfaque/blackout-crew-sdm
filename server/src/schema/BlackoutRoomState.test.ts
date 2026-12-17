import {
  PLAYER_RADIUS,
  createDefaultStormState,
  createEmptyMatchStats,
  createInitialSubstations,
  type GameState,
} from "@blackout-crew/shared";
import { describe, expect, it } from "vitest";
import { BlackoutRoomState, syncGameStateToSchema } from "./BlackoutRoomState.js";

describe("Colyseus BlackoutRoomState schema projection", () => {
  it("projects GameState entities cleanly into Colyseus schema and prunes removed players", () => {
    const schema = new BlackoutRoomState();
    schema.roomCode = "GR42KM";

    const gameState: GameState = {
      phase: "playing",
      seed: 1,
      tick: 42,
      elapsedSec: 2.1,
      batteryPct: 91.5,
      players: {
        p1: {
          id: "p1",
          name: "Ada",
          role: "floodlight",
          isBot: false,
          isHost: true,
          ready: true,
          connected: true,
          x: 750,
          y: 500,
          radius: PLAYER_RADIUS,
          aimAngle: 0.5,
          carryingFuse: false,
          stunTimerSec: 0,
          pingCooldownSec: 0,
          interactingSubstationId: null,
        },
        p2: {
          id: "p2",
          name: "Bot-1",
          role: "electrician",
          isBot: true,
          isHost: false,
          ready: true,
          connected: true,
          x: 820,
          y: 500,
          radius: PLAYER_RADIUS,
          aimAngle: 0,
          carryingFuse: true,
          stunTimerSec: 0,
          pingCooldownSec: 0,
          interactingSubstationId: "sub-1",
        },
      },
      substations: createInitialSubstations(),
      shadows: [
        {
          id: "sh-1",
          x: 90,
          y: 90,
          radius: 20,
          speed: 112,
          frozen: true,
          frozenByPlayerId: "p1",
          targetPlayerId: "p2",
          attackCooldownSec: 0,
        },
      ],
      pings: [
        {
          id: "ping-1",
          playerId: "p1",
          playerName: "Ada",
          kind: "hold_breaker",
          x: 800,
          y: 360,
          ttlSec: 4.5,
        },
      ],
      storm: createDefaultStormState(),
      stats: createEmptyMatchStats(),
      nextEntitySeq: 5,
    };

    syncGameStateToSchema(gameState, schema);
    expect(schema.phase).toBe("playing");
    expect(schema.players.size).toBe(2);
    expect(schema.players.get("p2")?.carryingFuse).toBe(true);
    expect(schema.substations.length).toBe(5);
    expect(schema.substations[2]?.breakers.length).toBe(2);
    expect(schema.shadows[0]?.frozen).toBe(true);
    expect(schema.pings[0]?.kind).toBe("hold_breaker");

    // Removing a player and pings prunes cleanly
    delete gameState.players.p2;
    gameState.pings = [];
    syncGameStateToSchema(gameState, schema);
    expect(schema.players.size).toBe(1);
    expect(schema.pings.length).toBe(0);
  });
});
