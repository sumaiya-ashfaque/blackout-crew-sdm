import { DOWNTOWN_DISTRICT, MAP_PADDING, type DistrictMap } from "./map.js";
import { getRoleSpec } from "./roles.js";
import type { PlayerInput, PlayerState, Rect, Vec2 } from "./types.js";

/**
 * Push a circle out of an axis-aligned rectangle along the minimum penetration axis.
 */
export function resolveCircleRect(pos: Vec2, radius: number, rect: Rect): Vec2 {
  const closestX = Math.max(rect.x, Math.min(pos.x, rect.x + rect.w));
  const closestY = Math.max(rect.y, Math.min(pos.y, rect.y + rect.h));
  const dx = pos.x - closestX;
  const dy = pos.y - closestY;
  const distSq = dx * dx + dy * dy;

  if (distSq >= radius * radius) {
    return pos;
  }

  if (distSq > 1e-8) {
    const dist = Math.sqrt(distSq);
    const overlap = radius - dist;
    return {
      x: pos.x + (dx / dist) * overlap,
      y: pos.y + (dy / dist) * overlap,
    };
  }

  // Center is inside the rectangle: push to nearest edge
  const left = pos.x - rect.x;
  const right = rect.x + rect.w - pos.x;
  const top = pos.y - rect.y;
  const bottom = rect.y + rect.h - pos.y;
  const minEdge = Math.min(left, right, top, bottom);

  if (minEdge === left) return { x: rect.x - radius, y: pos.y };
  if (minEdge === right) return { x: rect.x + rect.w + radius, y: pos.y };
  if (minEdge === top) return { x: pos.x, y: rect.y - radius };
  return { x: pos.x, y: rect.y + rect.h + radius };
}

export function resolveCircleMap(
  pos: Vec2,
  radius: number,
  map: DistrictMap = DOWNTOWN_DISTRICT,
): Vec2 {
  let out: Vec2 = {
    x: Math.max(MAP_PADDING + radius, Math.min(map.width - MAP_PADDING - radius, pos.x)),
    y: Math.max(MAP_PADDING + radius, Math.min(map.height - MAP_PADDING - radius, pos.y)),
  };

  for (let iter = 0; iter < 2; iter++) {
    for (const obs of map.obstacles) {
      out = resolveCircleRect(out, radius, obs);
    }
    out = {
      x: Math.max(MAP_PADDING + radius, Math.min(map.width - MAP_PADDING - radius, out.x)),
      y: Math.max(MAP_PADDING + radius, Math.min(map.height - MAP_PADDING - radius, out.y)),
    };
  }
  return out;
}

export function stepPlayerMovement(
  player: PlayerState,
  input: PlayerInput,
  dt: number,
  map: DistrictMap = DOWNTOWN_DISTRICT,
): void {
  player.aimAngle = input.aimAngle;

  if (player.stunTimerSec > 0) {
    player.stunTimerSec = Math.max(0, player.stunTimerSec - dt);
    return;
  }

  if (!player.connected) {
    return;
  }

  let mx = input.moveX;
  let my = input.moveY;
  const mag = Math.hypot(mx, my);
  if (mag > 1) {
    mx /= mag;
    my /= mag;
  }

  const spec = getRoleSpec(player.role);
  const carryMult = player.carryingFuse ? spec.fuseCarrySpeedMultiplier : 1;
  const speed = spec.moveSpeed * carryMult;

  const target: Vec2 = {
    x: player.x + mx * speed * dt,
    y: player.y + my * speed * dt,
  };

  const resolved = resolveCircleMap(target, player.radius, map);
  player.x = resolved.x;
  player.y = resolved.y;
}
