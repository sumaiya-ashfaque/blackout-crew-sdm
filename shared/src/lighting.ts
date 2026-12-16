import { DOWNTOWN_DISTRICT, type DistrictMap } from "./map.js";
import { getRoleSpec } from "./roles.js";
import type { PlayerState, Rect, Vec2 } from "./types.js";

/**
 * Normalize angle delta into [-PI, PI].
 */
export function normalizeAngleDelta(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

/**
 * Liang-Barsky segment-vs-AABB intersection check.
 */
export function segmentIntersectsRect(a: Vec2, b: Vec2, rect: Rect): boolean {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  let t0 = 0;
  let t1 = 1;

  const edges: Array<[number, number]> = [
    [-dx, a.x - rect.x],
    [dx, rect.x + rect.w - a.x],
    [-dy, a.y - rect.y],
    [dy, rect.y + rect.h - a.y],
  ];

  for (const [p, q] of edges) {
    if (Math.abs(p) < 1e-9) {
      if (q < 0) return false;
    } else {
      const r = q / p;
      if (p < 0) {
        if (r > t1) return false;
        if (r > t0) t0 = r;
      } else {
        if (r < t0) return false;
        if (r < t1) t1 = r;
      }
    }
  }

  return t0 <= t1;
}

export function hasLineOfSight(
  origin: Vec2,
  target: Vec2,
  map: DistrictMap = DOWNTOWN_DISTRICT,
): boolean {
  return !map.obstacles.some((obs) => segmentIntersectsRect(origin, target, obs));
}

export function isPointInLightCone(
  origin: Vec2,
  aimAngle: number,
  range: number,
  halfAngleRad: number,
  target: Vec2,
  targetRadius = 0,
  map: DistrictMap = DOWNTOWN_DISTRICT,
): boolean {
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  const dist = Math.hypot(dx, dy);

  if (dist > range + targetRadius) return false;
  if (dist <= Math.max(12, targetRadius)) return true;

  const angleToTarget = Math.atan2(dy, dx);
  const delta = Math.abs(normalizeAngleDelta(angleToTarget - aimAngle));
  const angularSlop = Math.asin(Math.min(1, targetRadius / dist));
  if (delta > halfAngleRad + angularSlop) return false;

  return hasLineOfSight(origin, target, map);
}

/**
 * Return the ID of the first player whose active shadow-freezing light beam illuminates the target.
 */
export function findIlluminatingFreezer(
  players: readonly PlayerState[],
  target: Vec2,
  targetRadius: number,
  map: DistrictMap = DOWNTOWN_DISTRICT,
): string | null {
  for (const player of players) {
    if (!player.connected || player.stunTimerSec > 0) continue;
    const spec = getRoleSpec(player.role);
    if (!spec.beamFreezesShadows) continue;
    if (
      isPointInLightCone(
        { x: player.x, y: player.y },
        player.aimAngle,
        spec.beamRange,
        spec.beamHalfAngleRad,
        target,
        targetRadius,
        map,
      )
    ) {
      return player.id;
    }
  }
  return null;
}
