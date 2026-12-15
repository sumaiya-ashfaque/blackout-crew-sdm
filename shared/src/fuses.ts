import { DOWNTOWN_DISTRICT, type DistrictMap } from "./map.js";
import type { GameState, PlayerInput, PlayerState } from "./types.js";

export const FUSE_INTERACT_MARGIN = 22;

function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(ax - bx, ay - by);
}

export function tryPickupFuse(player: PlayerState, map: DistrictMap = DOWNTOWN_DISTRICT): boolean {
  if (player.carryingFuse || player.stunTimerSec > 0 || !player.connected) {
    return false;
  }
  const nearDepot = map.fuseDepots.some(
    (d) => dist(player.x, player.y, d.x, d.y) <= d.radius + player.radius + FUSE_INTERACT_MARGIN,
  );
  if (!nearDepot) return false;
  player.carryingFuse = true;
  return true;
}

export function tryInstallFuse(state: GameState, player: PlayerState): string | null {
  if (!player.carryingFuse || player.stunTimerSec > 0 || !player.connected) {
    return null;
  }
  for (const sub of state.substations) {
    if (sub.kind !== "standard" || sub.status !== "blown") continue;
    const within =
      dist(player.x, player.y, sub.x, sub.y) <= sub.radius + player.radius + FUSE_INTERACT_MARGIN;
    if (!within) continue;

    player.carryingFuse = false;
    sub.status = "needs_wiring";
    sub.progress = 0;
    state.stats.fusesInstalled += 1;
    const ps = state.stats.perPlayer[player.id];
    if (ps) {
      ps.fusesDelivered += 1;
    }
    return sub.id;
  }
  return null;
}

export function stepFuseInteractions(
  state: GameState,
  inputs: Record<string, PlayerInput>,
  map: DistrictMap = DOWNTOWN_DISTRICT,
): { pickedUp: string[]; installed: Array<{ playerId: string; substationId: string }> } {
  const pickedUp: string[] = [];
  const installed: Array<{ playerId: string; substationId: string }> = [];

  for (const player of Object.values(state.players)) {
    const input = inputs[player.id];
    if (!input?.interact) continue;

    if (player.carryingFuse) {
      const subId = tryInstallFuse(state, player);
      if (subId) {
        installed.push({ playerId: player.id, substationId: subId });
      }
    } else if (tryPickupFuse(player, map)) {
      pickedUp.push(player.id);
    }
  }

  return { pickedUp, installed };
}
