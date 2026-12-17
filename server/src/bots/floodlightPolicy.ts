import {
  DOWNTOWN_DISTRICT,
  createIdleInput,
  type DistrictMap,
  type GameState,
  type PlayerInput,
  type PlayerState,
  type ShadowState,
} from "@blackout-crew/shared";
import { computeSteeringVector } from "./navigation.js";

function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(ax - bx, ay - by);
}

function nearestShadow(
  from: { x: number; y: number },
  shadows: readonly ShadowState[],
): ShadowState | null {
  let best: ShadowState | null = null;
  let bestD = Number.POSITIVE_INFINITY;
  for (const sh of shadows) {
    const d = dist(from.x, from.y, sh.x, sh.y);
    const weight = sh.frozen ? 1.15 : 0.85;
    if (d * weight < bestD) {
      bestD = d * weight;
      best = sh;
    }
  }
  return best;
}

/**
 * Floodlight bot policy: escort active workers, track nearby shadows with the beam,
 * and assist objectives when the area is clear.
 */
export function computeFloodlightBotInput(
  state: GameState,
  bot: PlayerState,
  map: DistrictMap = DOWNTOWN_DISTRICT,
): PlayerInput {
  const teammates = Object.values(state.players).filter((p) => p.id !== bot.id && p.connected);
  const workingMate =
    teammates.find((p) => p.interactingSubstationId !== null) ??
    teammates.find((p) => p.role === "electrician") ??
    teammates[0] ??
    null;

  const anchor = workingMate ? { x: workingMate.x, y: workingMate.y } : { x: bot.x, y: bot.y };
  const threat = nearestShadow(anchor, state.shadows);

  // If a shadow threatens the anchor within 380px, position slightly offset from teammate and aim directly at shadow
  if (threat && dist(anchor.x, anchor.y, threat.x, threat.y) <= 420) {
    const angleToThreat = Math.atan2(threat.y - bot.y, threat.x - bot.x);
    const distToThreat = dist(bot.x, bot.y, threat.x, threat.y);

    // Stay within optimal beam freeze band (~150-240px from shadow, near teammate)
    if (distToThreat > 250) {
      const steer = computeSteeringVector(bot, threat, map);
      return {
        moveX: steer.moveX,
        moveY: steer.moveY,
        aimAngle: angleToThreat,
        interact: false,
        ping: null,
      };
    }

    if (distToThreat < 90) {
      // Back off slightly while maintaining beam lock
      return {
        moveX: -Math.cos(angleToThreat),
        moveY: -Math.sin(angleToThreat),
        aimAngle: angleToThreat,
        interact: false,
        ping: null,
      };
    }

    return {
      moveX: 0,
      moveY: 0,
      aimAngle: angleToThreat,
      interact: false,
      ping: null,
    };
  }

  // Escort working teammate at ~95px distance while sweeping beam outward
  if (workingMate && dist(bot.x, bot.y, workingMate.x, workingMate.y) > 115) {
    const steer = computeSteeringVector(bot, workingMate, map);
    const aim = threat
      ? Math.atan2(threat.y - bot.y, threat.x - bot.x)
      : Math.atan2(steer.moveY, steer.moveX);
    return {
      moveX: steer.moveX,
      moveY: steer.moveY,
      aimAngle: aim,
      interact: false,
      ping: null,
    };
  }

  // If standing near a wiring substation with no nearby shadows, help wire
  const wiringSub = state.substations.find(
    (s) =>
      s.kind === "standard" &&
      s.status === "needs_wiring" &&
      dist(bot.x, bot.y, s.x, s.y) <= s.radius + bot.radius + 20,
  );
  if (wiringSub) {
    return {
      moveX: 0,
      moveY: 0,
      aimAngle: threat ? Math.atan2(threat.y - bot.y, threat.x - bot.x) : bot.aimAngle,
      interact: true,
      ping: null,
    };
  }

  return createIdleInput(threat ? Math.atan2(threat.y - bot.y, threat.x - bot.x) : bot.aimAngle);
}
