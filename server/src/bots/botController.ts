import {
  DOWNTOWN_DISTRICT,
  createIdleInput,
  type DistrictMap,
  type GameState,
  type PlayerInput,
  type PlayerState,
} from "@blackout-crew/shared";
import { computeElectricianBotInput } from "./electricianPolicy.js";
import { computeFloodlightBotInput } from "./floodlightPolicy.js";
import { computeSteeringVector } from "./navigation.js";
import { computeRelayBotInput } from "./relayPolicy.js";

function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(ax - bx, ay - by);
}

function moveOrInteractPad(
  bot: PlayerState,
  pad: { x: number; y: number; radius: number },
  aimTarget: { x: number; y: number },
  map: DistrictMap,
): PlayerInput {
  const d = dist(bot.x, bot.y, pad.x, pad.y);
  if (d <= pad.radius + bot.radius + 10) {
    return {
      moveX: 0,
      moveY: 0,
      aimAngle: Math.atan2(aimTarget.y - bot.y, aimTarget.x - bot.x),
      interact: true,
      ping: null,
    };
  }
  const steer = computeSteeringVector(bot, pad, map);
  return {
    moveX: steer.moveX,
    moveY: steer.moveY,
    aimAngle: Math.atan2(steer.moveY, steer.moveX),
    interact: false,
    ping: null,
  };
}

/**
 * Coordinate bots to pair with humans (or each other) on dual-breaker switches.
 */
export function computeDualBreakerAssistInput(
  state: GameState,
  bot: PlayerState,
  map: DistrictMap = DOWNTOWN_DISTRICT,
): PlayerInput | null {
  const offlineDuals = state.substations.filter(
    (s) => s.kind === "dual_breaker" && s.status !== "restored" && s.breakers,
  );
  if (offlineDuals.length === 0) return null;

  const connectedPlayers = Object.values(state.players).filter((p) => p.connected);

  // 1. High priority: someone else is ALREADY holding Switch A or B -> nearest free bot pairs immediately
  for (const sub of offlineDuals) {
    const [padA, padB] = sub.breakers!;
    const aHolder =
      padA.heldByPlayerId && padA.heldByPlayerId !== bot.id ? padA.heldByPlayerId : null;
    const bHolder =
      padB.heldByPlayerId && padB.heldByPlayerId !== bot.id ? padB.heldByPlayerId : null;

    if (aHolder && (!padB.heldByPlayerId || padB.heldByPlayerId === bot.id)) {
      const otherCloserBot = connectedPlayers.some(
        (p) =>
          p.isBot &&
          p.id !== bot.id &&
          p.id !== aHolder &&
          dist(p.x, p.y, padB.x, padB.y) + 15 < dist(bot.x, bot.y, padB.x, padB.y),
      );
      if (!otherCloserBot) {
        return moveOrInteractPad(bot, padB, sub, map);
      }
    }

    if (bHolder && (!padA.heldByPlayerId || padA.heldByPlayerId === bot.id)) {
      const otherCloserBot = connectedPlayers.some(
        (p) =>
          p.isBot &&
          p.id !== bot.id &&
          p.id !== bHolder &&
          dist(p.x, p.y, padA.x, padA.y) + 15 < dist(bot.x, bot.y, padA.x, padA.y),
      );
      if (!otherCloserBot) {
        return moveOrInteractPad(bot, padA, sub, map);
      }
    }
  }

  // 2. If all standard substations are restored, deterministically split crew across Pad A & Pad B
  const hasOfflineStandard = state.substations.some(
    (s) => s.kind === "standard" && s.status !== "restored",
  );
  if (!hasOfflineStandard) {
    const sub = offlineDuals[0]!;
    const [padA, padB] = sub.breakers!;
    const sortedIds = connectedPlayers.map((p) => p.id).sort();
    const myRank = sortedIds.indexOf(bot.id);
    const chosenPad = myRank % 2 === 0 ? padA : padB;
    return moveOrInteractPad(bot, chosenPad, sub, map);
  }

  return null;
}

/**
 * Respond to active teammate pings (hold_breaker, need_light, danger, fuse_here).
 */
export function computePingResponseInput(
  state: GameState,
  bot: PlayerState,
  map: DistrictMap = DOWNTOWN_DISTRICT,
): PlayerInput | null {
  const teammatePings = state.pings.filter((p) => p.playerId !== bot.id);
  if (teammatePings.length === 0) return null;

  const latest = teammatePings[teammatePings.length - 1]!;

  if (latest.kind === "hold_breaker") {
    const dual = state.substations
      .filter((s) => s.kind === "dual_breaker" && s.status !== "restored" && s.breakers)
      .sort((a, b) => dist(latest.x, latest.y, a.x, a.y) - dist(latest.x, latest.y, b.x, b.y))[0];
    if (dual?.breakers) {
      const [padA, padB] = dual.breakers;
      const targetPad =
        padA.heldByPlayerId && padA.heldByPlayerId !== bot.id
          ? padB
          : padB.heldByPlayerId && padB.heldByPlayerId !== bot.id
            ? padA
            : dist(latest.x, latest.y, padA.x, padA.y) < dist(latest.x, latest.y, padB.x, padB.y)
              ? padB
              : padA;
      return moveOrInteractPad(bot, targetPad, dual, map);
    }
  }

  if (
    (latest.kind === "need_light" || latest.kind === "danger") &&
    (bot.role === "floodlight" || bot.role === "relay")
  ) {
    const d = dist(bot.x, bot.y, latest.x, latest.y);
    const threat = state.shadows
      .slice()
      .sort((a, b) => dist(latest.x, latest.y, a.x, a.y) - dist(latest.x, latest.y, b.x, b.y))[0];
    const aim = threat
      ? Math.atan2(threat.y - bot.y, threat.x - bot.x)
      : Math.atan2(latest.y - bot.y, latest.x - bot.x);
    if (d > 140) {
      const steer = computeSteeringVector(bot, latest, map);
      return {
        moveX: steer.moveX,
        moveY: steer.moveY,
        aimAngle: aim,
        interact: false,
        ping: null,
      };
    }
    return {
      moveX: 0,
      moveY: 0,
      aimAngle: aim,
      interact: false,
      ping: null,
    };
  }

  return null;
}

/**
 * Pure bot decision entry point.
 * Reads public GameState and returns a standard PlayerInput routed through the same server pipeline as humans.
 */
export function computeBotInput(
  state: GameState,
  botId: string,
  map: DistrictMap = DOWNTOWN_DISTRICT,
): PlayerInput {
  const bot = state.players[botId];
  if (!bot || !bot.isBot || !bot.connected || state.phase !== "playing" || bot.stunTimerSec > 0) {
    return createIdleInput(bot?.aimAngle ?? 0);
  }

  const dualAssist = computeDualBreakerAssistInput(state, bot, map);
  if (dualAssist) return dualAssist;

  const pingResponse = computePingResponseInput(state, bot, map);
  if (pingResponse) return pingResponse;

  switch (bot.role) {
    case "floodlight":
      return computeFloodlightBotInput(state, bot, map);
    case "electrician":
      return computeElectricianBotInput(state, bot, map);
    case "relay":
      return computeRelayBotInput(state, bot, map);
  }
}
