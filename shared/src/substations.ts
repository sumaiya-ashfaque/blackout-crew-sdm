import { getRoleSpec } from "./roles.js";
import type { GameState, PlayerInput, PlayerState } from "./types.js";

export const WIRING_INTERACT_MARGIN = 26;
export const WIRING_INTERRUPT_PENALTY_PCT = 14;

function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(ax - bx, ay - by);
}

/**
 * Step standard substation wiring progression. Returns IDs of substations restored on this tick.
 */
export function stepSubstationWiring(
  state: GameState,
  inputs: Record<string, PlayerInput>,
  dt: number,
): string[] {
  const newlyRestored: string[] = [];
  const allPlayers = Object.values(state.players);

  for (const player of allPlayers) {
    player.interactingSubstationId = null;
  }

  for (const sub of state.substations) {
    if (sub.kind !== "standard" || sub.status !== "needs_wiring") continue;

    let ratePerSec = 0;
    const activeWorkers: PlayerState[] = [];

    for (const player of allPlayers) {
      const input = inputs[player.id];
      if (!input?.interact || !player.connected || player.stunTimerSec > 0) continue;
      const within =
        dist(player.x, player.y, sub.x, sub.y) <=
        sub.radius + player.radius + WIRING_INTERACT_MARGIN;
      if (!within) continue;

      player.interactingSubstationId = sub.id;
      activeWorkers.push(player);
      ratePerSec += getRoleSpec(player.role).repairRatePerSec;
    }

    if (activeWorkers.length === 0) continue;

    // Relay Tech aura boosts nearby repair speed when Relay is standing within aura radius
    const hasRelayAura = allPlayers.some((p) => {
      if (!p.connected || p.stunTimerSec > 0) return false;
      const spec = getRoleSpec(p.role);
      return (
        spec.assistAuraBonusPerSec > 0 && dist(p.x, p.y, sub.x, sub.y) <= spec.assistAuraRadius
      );
    });
    if (hasRelayAura) {
      ratePerSec += getRoleSpec("relay").assistAuraBonusPerSec;
    }

    sub.progress = Math.min(100, sub.progress + ratePerSec * dt);

    for (const worker of activeWorkers) {
      const ps = state.stats.perPlayer[worker.id];
      if (ps) ps.wiringContribSec += dt;
    }

    if (sub.progress >= 100) {
      sub.progress = 100;
      sub.status = "restored";
      state.stats.substationsRestored += 1;
      newlyRestored.push(sub.id);
    }
  }

  return newlyRestored;
}

/**
 * Roll back active substation wiring progress slightly if a shadow stuns the working player.
 */
export function interruptPlayerWiring(state: GameState, player: PlayerState): void {
  if (!player.interactingSubstationId) return;
  const sub = state.substations.find((s) => s.id === player.interactingSubstationId);
  if (sub && sub.kind === "standard" && sub.status === "needs_wiring") {
    sub.progress = Math.max(0, sub.progress - WIRING_INTERRUPT_PENALTY_PCT);
  }
  player.interactingSubstationId = null;
}
