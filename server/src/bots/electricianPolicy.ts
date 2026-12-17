import {
  DOWNTOWN_DISTRICT,
  createIdleInput,
  type DistrictMap,
  type GameState,
  type PlayerInput,
  type PlayerState,
} from "@blackout-crew/shared";
import { computeSteeringVector } from "./navigation.js";

function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(ax - bx, ay - by);
}

/**
 * Electrician bot policy: fetch replacement fuses for blown substations,
 * install them, and wire ready substations to 100%.
 */
export function computeElectricianBotInput(
  state: GameState,
  bot: PlayerState,
  map: DistrictMap = DOWNTOWN_DISTRICT,
): PlayerInput {
  // 1. If already carrying a fuse, deliver to nearest blown standard substation
  if (bot.carryingFuse) {
    const blownSubs = state.substations
      .filter((s) => s.kind === "standard" && s.status === "blown")
      .sort((a, b) => dist(bot.x, bot.y, a.x, a.y) - dist(bot.x, bot.y, b.x, b.y));
    const target = blownSubs[0];
    if (target) {
      const d = dist(bot.x, bot.y, target.x, target.y);
      if (d <= target.radius + bot.radius + 14) {
        return {
          moveX: 0,
          moveY: 0,
          aimAngle: Math.atan2(target.y - bot.y, target.x - bot.x),
          interact: true,
          ping: null,
        };
      }
      const steer = computeSteeringVector(bot, target, map);
      return {
        moveX: steer.moveX,
        moveY: steer.moveY,
        aimAngle: Math.atan2(steer.moveY, steer.moveX),
        interact: false,
        ping: null,
      };
    }
  }

  // 2. If any standard substation needs wiring, wire the nearest one
  const wiringSubs = state.substations
    .filter((s) => s.kind === "standard" && s.status === "needs_wiring")
    .sort((a, b) => dist(bot.x, bot.y, a.x, a.y) - dist(bot.x, bot.y, b.x, b.y));
  const wireTarget = wiringSubs[0];
  if (wireTarget) {
    const d = dist(bot.x, bot.y, wireTarget.x, wireTarget.y);
    if (d <= wireTarget.radius + bot.radius + 18) {
      return {
        moveX: 0,
        moveY: 0,
        aimAngle: Math.atan2(wireTarget.y - bot.y, wireTarget.x - bot.x),
        interact: true,
        ping: null,
      };
    }
    const steer = computeSteeringVector(bot, wireTarget, map);
    return {
      moveX: steer.moveX,
      moveY: steer.moveY,
      aimAngle: Math.atan2(steer.moveY, steer.moveX),
      interact: false,
      ping: null,
    };
  }

  // 3. Otherwise if blown substations remain, fetch a fuse from nearest depot
  const hasBlown = state.substations.some((s) => s.kind === "standard" && s.status === "blown");
  if (hasBlown && !bot.carryingFuse) {
    const depots = [...map.fuseDepots].sort(
      (a, b) => dist(bot.x, bot.y, a.x, a.y) - dist(bot.x, bot.y, b.x, b.y),
    );
    const depot = depots[0];
    if (depot) {
      const d = dist(bot.x, bot.y, depot.x, depot.y);
      if (d <= depot.radius + bot.radius + 14) {
        return {
          moveX: 0,
          moveY: 0,
          aimAngle: Math.atan2(depot.y - bot.y, depot.x - bot.x),
          interact: true,
          ping: null,
        };
      }
      const steer = computeSteeringVector(bot, depot, map);
      return {
        moveX: steer.moveX,
        moveY: steer.moveY,
        aimAngle: Math.atan2(steer.moveY, steer.moveX),
        interact: false,
        ping: null,
      };
    }
  }

  // 4. Fallback: help on an offline dual-breaker pad
  const dual = state.substations.find(
    (s) => s.kind === "dual_breaker" && s.status !== "restored" && s.breakers,
  );
  if (dual?.breakers) {
    const [padA, padB] = dual.breakers;
    const chosen =
      padA.heldByPlayerId && padA.heldByPlayerId !== bot.id
        ? padB
        : padB.heldByPlayerId && padB.heldByPlayerId !== bot.id
          ? padA
          : dist(bot.x, bot.y, padA.x, padA.y) <= dist(bot.x, bot.y, padB.x, padB.y)
            ? padA
            : padB;
    const d = dist(bot.x, bot.y, chosen.x, chosen.y);
    if (d <= chosen.radius + bot.radius + 10) {
      return {
        moveX: 0,
        moveY: 0,
        aimAngle: Math.atan2(dual.y - bot.y, dual.x - bot.x),
        interact: true,
        ping: null,
      };
    }
    const steer = computeSteeringVector(bot, chosen, map);
    return {
      moveX: steer.moveX,
      moveY: steer.moveY,
      aimAngle: Math.atan2(steer.moveY, steer.moveX),
      interact: false,
      ping: null,
    };
  }

  return createIdleInput(bot.aimAngle);
}
