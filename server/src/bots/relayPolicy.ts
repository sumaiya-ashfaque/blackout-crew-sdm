import {
  DOWNTOWN_DISTRICT,
  type DistrictMap,
  type GameState,
  type PlayerInput,
  type PlayerState,
} from "@blackout-crew/shared";
import { computeElectricianBotInput } from "./electricianPolicy.js";
import { computeSteeringVector } from "./navigation.js";

function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(ax - bx, ay - by);
}

/**
 * Relay Tech bot policy: prioritize dual-breaker pairing, ward off close shadows,
 * boost nearby wiring with the Relay aura, and fall back to fuse/wiring logistics.
 */
export function computeRelayBotInput(
  state: GameState,
  bot: PlayerState,
  map: DistrictMap = DOWNTOWN_DISTRICT,
): PlayerInput {
  // 1. Pair with any open dual-breaker substation where a teammate is waiting or nearby
  const duals = state.substations.filter(
    (s) => s.kind === "dual_breaker" && s.status !== "restored" && s.breakers,
  );

  for (const sub of duals) {
    const [padA, padB] = sub.breakers!;
    const aHeldByOther = padA.heldByPlayerId !== null && padA.heldByPlayerId !== bot.id;
    const bHeldByOther = padB.heldByPlayerId !== null && padB.heldByPlayerId !== bot.id;

    if (aHeldByOther || bHeldByOther) {
      const targetPad = aHeldByOther ? padB : padA;
      const d = dist(bot.x, bot.y, targetPad.x, targetPad.y);
      if (d <= targetPad.radius + bot.radius + 10) {
        return {
          moveX: 0,
          moveY: 0,
          aimAngle: Math.atan2(sub.y - bot.y, sub.x - bot.x),
          interact: true,
          ping: null,
        };
      }
      const steer = computeSteeringVector(bot, targetPad, map);
      return {
        moveX: steer.moveX,
        moveY: steer.moveY,
        aimAngle: Math.atan2(steer.moveY, steer.moveX),
        interact: false,
        ping: null,
      };
    }
  }

  // 2. If a close shadow threatens within 190px, briefly aim Relay lantern to freeze it
  const closeShadow = state.shadows.find((sh) => dist(bot.x, bot.y, sh.x, sh.y) <= 190);
  const baseInput = computeElectricianBotInput(state, bot, map);
  if (closeShadow) {
    return {
      ...baseInput,
      aimAngle: Math.atan2(closeShadow.y - bot.y, closeShadow.x - bot.x),
    };
  }

  return baseInput;
}
