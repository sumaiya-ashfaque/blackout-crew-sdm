import { getRoleSpec } from "./roles.js";
import type { GameState, PlayerInput } from "./types.js";

/** Base fill rate when two players hold Switch A and Switch B simultaneously (2.5s sync). */
export const DUAL_BREAKER_BASE_RATE_PER_SEC = 40;
/** Smooth progress decay rate when one or both switches are released before lock-in. */
export const DUAL_BREAKER_DECAY_PER_SEC = 18;
export const BREAKER_INTERACT_MARGIN = 18;

function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(ax - bx, ay - by);
}

/**
 * Step two-player dual-breaker synchronization rules.
 * Requires two distinct connected, unstunned players holding Switch A and Switch B simultaneously.
 */
export function stepDualBreakers(
  state: GameState,
  inputs: Record<string, PlayerInput>,
  dt: number,
): string[] {
  const newlyRestored: string[] = [];
  const allPlayers = Object.values(state.players);

  for (const sub of state.substations) {
    if (sub.kind !== "dual_breaker" || !sub.breakers) continue;
    const [padA, padB] = sub.breakers;

    if (sub.status === "restored") {
      padA.heldByPlayerId = null;
      padB.heldByPlayerId = null;
      continue;
    }

    padA.heldByPlayerId = null;
    padB.heldByPlayerId = null;

    // Assign each eligible player holding interact to whichever pad they stand on (preferring closer pad)
    for (const player of allPlayers) {
      const input = inputs[player.id];
      if (!input?.interact || !player.connected || player.stunTimerSec > 0) continue;

      const dA = dist(player.x, player.y, padA.x, padA.y);
      const dB = dist(player.x, player.y, padB.x, padB.y);
      const maxA = padA.radius + player.radius + BREAKER_INTERACT_MARGIN;
      const maxB = padB.radius + player.radius + BREAKER_INTERACT_MARGIN;

      if (
        dA <= maxA &&
        (dA <= dB || padB.heldByPlayerId !== null) &&
        padA.heldByPlayerId === null
      ) {
        padA.heldByPlayerId = player.id;
        player.interactingSubstationId = sub.id;
      } else if (dB <= maxB && padB.heldByPlayerId === null) {
        padB.heldByPlayerId = player.id;
        player.interactingSubstationId = sub.id;
      }
    }

    const holderA = padA.heldByPlayerId ? state.players[padA.heldByPlayerId] : null;
    const holderB = padB.heldByPlayerId ? state.players[padB.heldByPlayerId] : null;

    if (holderA && holderB && holderA.id !== holderB.id) {
      const avgFactor =
        (getRoleSpec(holderA.role).breakerSyncFactor +
          getRoleSpec(holderB.role).breakerSyncFactor) /
        2;
      sub.progress = Math.min(100, sub.progress + DUAL_BREAKER_BASE_RATE_PER_SEC * avgFactor * dt);

      if (sub.progress >= 100) {
        sub.progress = 100;
        sub.status = "restored";
        padA.heldByPlayerId = null;
        padB.heldByPlayerId = null;
        state.stats.substationsRestored += 1;
        state.stats.dualBreakersSynced += 1;
        const psA = state.stats.perPlayer[holderA.id];
        const psB = state.stats.perPlayer[holderB.id];
        if (psA) psA.breakersSynced += 1;
        if (psB) psB.breakersSynced += 1;
        newlyRestored.push(sub.id);
      }
    } else if (sub.progress > 0) {
      sub.progress = Math.max(0, sub.progress - DUAL_BREAKER_DECAY_PER_SEC * dt);
    }
  }

  return newlyRestored;
}
