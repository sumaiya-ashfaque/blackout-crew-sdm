import {
  MAX_PLAYERS,
  PLAYER_RADIUS,
  PLAYER_SPAWNS,
  pickComplementaryRole,
  type PlayerState,
} from "@blackout-crew/shared";

const BOT_CALLSIGNS = ["Beacon-Bot", "Spark-Bot", "Relay-Bot", "Grid-Bot"] as const;

export function createBotPlayer(
  existingPlayers: Record<string, PlayerState>,
  botSeq: number,
): PlayerState | null {
  const list = Object.values(existingPlayers);
  if (list.length >= MAX_PLAYERS) {
    return null;
  }

  const usedNames = new Set(list.map((p) => p.name));
  const name = BOT_CALLSIGNS.find((n) => !usedNames.has(n)) ?? `Crew-Bot-${botSeq}`;
  const role = pickComplementaryRole(list.map((p) => p.role));
  const spawn = PLAYER_SPAWNS[list.length % PLAYER_SPAWNS.length] ?? PLAYER_SPAWNS[0]!;

  return {
    id: `bot-${botSeq}`,
    name,
    role,
    isBot: true,
    isHost: false,
    ready: true,
    connected: true,
    x: spawn.x,
    y: spawn.y,
    radius: PLAYER_RADIUS,
    aimAngle: 0,
    carryingFuse: false,
    stunTimerSec: 0,
    pingCooldownSec: 0,
    interactingSubstationId: null,
  };
}

export function findRemovableBotId(
  players: Record<string, PlayerState>,
  requestedBotId?: string,
): string | null {
  if (requestedBotId) {
    const p = players[requestedBotId];
    return p && p.isBot ? p.id : null;
  }
  const bots = Object.values(players).filter((p) => p.isBot);
  return bots.length > 0 ? bots[bots.length - 1]!.id : null;
}
