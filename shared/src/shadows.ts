import { findIlluminatingFreezer } from "./lighting.js";
import { DOWNTOWN_DISTRICT, type DistrictMap } from "./map.js";
import { resolveCircleMap } from "./movement.js";
import type { SeededRng } from "./rng.js";
import { interruptPlayerWiring } from "./substations.js";
import { SHADOW_RADIUS, type GameState, type PlayerState, type ShadowState } from "./types.js";

export const SHADOW_BASE_SPEED = 112;
export const SHADOW_SURGE_SPEED_MULT = 1.28;
export const SHADOW_STUN_SEC = 1.4;
export const SHADOW_ATTACK_COOLDOWN_SEC = 3.2;

function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(ax - bx, ay - by);
}

export function spawnShadow(
  state: GameState,
  rng: SeededRng,
  map: DistrictMap = DOWNTOWN_DISTRICT,
): ShadowState {
  const spawn = rng.pick(map.shadowSpawns);
  const shadow: ShadowState = {
    id: `shadow-${state.nextEntitySeq++}`,
    x: spawn.x,
    y: spawn.y,
    radius: SHADOW_RADIUS,
    speed: SHADOW_BASE_SPEED,
    frozen: false,
    frozenByPlayerId: null,
    targetPlayerId: null,
    attackCooldownSec: 0,
  };
  state.shadows.push(shadow);
  return shadow;
}

function chooseShadowTarget(
  shadow: ShadowState,
  players: readonly PlayerState[],
): PlayerState | null {
  let best: PlayerState | null = null;
  let bestScore = Number.POSITIVE_INFINITY;

  for (const p of players) {
    if (!p.connected) continue;
    const d = dist(shadow.x, shadow.y, p.x, p.y);
    // Prioritize players currently wiring or holding a breaker (encourages Floodlight cover!)
    const wiringPriority = p.interactingSubstationId ? 0.65 : 1.0;
    const stunnedPenalty = p.stunTimerSec > 0 ? 2.2 : 1.0;
    const score = d * wiringPriority * stunnedPenalty;
    if (score < bestScore) {
      bestScore = score;
      best = p;
    }
  }
  return best;
}

export function stepShadows(
  state: GameState,
  dt: number,
  map: DistrictMap = DOWNTOWN_DISTRICT,
): { stunnedPlayerIds: string[] } {
  const players = Object.values(state.players);
  const stunnedPlayerIds: string[] = [];
  const surgeMult = state.storm.activeSec > 0 ? SHADOW_SURGE_SPEED_MULT : 1.0;

  for (const shadow of state.shadows) {
    if (shadow.attackCooldownSec > 0) {
      shadow.attackCooldownSec = Math.max(0, shadow.attackCooldownSec - dt);
    }

    const freezerId = findIlluminatingFreezer(
      players,
      { x: shadow.x, y: shadow.y },
      shadow.radius,
      map,
    );
    if (freezerId) {
      shadow.frozen = true;
      shadow.frozenByPlayerId = freezerId;
      state.stats.shadowsFrozenSec += dt;
      const ps = state.stats.perPlayer[freezerId];
      if (ps) ps.shadowsFrozenSec += dt;
      continue;
    }

    shadow.frozen = false;
    shadow.frozenByPlayerId = null;

    const target = chooseShadowTarget(shadow, players);
    shadow.targetPlayerId = target ? target.id : null;
    if (!target) continue;

    const dx = target.x - shadow.x;
    const dy = target.y - shadow.y;
    const d = Math.hypot(dx, dy);

    if (d > 1) {
      const step = shadow.speed * surgeMult * dt;
      const next = resolveCircleMap(
        {
          x: shadow.x + (dx / d) * step,
          y: shadow.y + (dy / d) * step,
        },
        shadow.radius,
        map,
      );
      shadow.x = next.x;
      shadow.y = next.y;
    }

    const afterDist = dist(shadow.x, shadow.y, target.x, target.y);
    if (
      afterDist <= shadow.radius + target.radius + 4 &&
      shadow.attackCooldownSec <= 0 &&
      target.stunTimerSec <= 0
    ) {
      target.stunTimerSec = SHADOW_STUN_SEC;
      interruptPlayerWiring(state, target);
      shadow.attackCooldownSec = SHADOW_ATTACK_COOLDOWN_SEC;
      stunnedPlayerIds.push(target.id);
    }
  }

  return { stunnedPlayerIds };
}
