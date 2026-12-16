import { DOWNTOWN_DISTRICT, type DistrictMap } from "./map.js";
import type { GameState, PingKind, PlayerInput, PlayerState } from "./types.js";

export const PING_COOLDOWN_SEC = 2.5;
export const PING_TTL_SEC = 6.0;
export const MAX_ACTIVE_PINGS = 12;

function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(ax - bx, ay - by);
}

export function inferContextPingKind(
  state: GameState,
  player: PlayerState,
  map: DistrictMap = DOWNTOWN_DISTRICT,
): PingKind {
  for (const sub of state.substations) {
    if (sub.status === "restored") continue;
    if (sub.kind === "dual_breaker" && dist(player.x, player.y, sub.x, sub.y) <= 150) {
      return "hold_breaker";
    }
    if (sub.status === "blown" && dist(player.x, player.y, sub.x, sub.y) <= 120) {
      return "fuse_here";
    }
  }
  if (state.shadows.some((sh) => !sh.frozen && dist(player.x, player.y, sh.x, sh.y) <= 190)) {
    return "danger";
  }
  if (map.fuseDepots.some((d) => dist(player.x, player.y, d.x, d.y) <= 95)) {
    return "fuse_here";
  }
  return "need_light";
}

export function stepPings(
  state: GameState,
  inputs: Record<string, PlayerInput>,
  dt: number,
  map: DistrictMap = DOWNTOWN_DISTRICT,
): void {
  // Decay existing pings
  for (const ping of state.pings) {
    ping.ttlSec -= dt;
  }
  state.pings = state.pings.filter((p) => p.ttlSec > 0);

  // Cooldown tick + spawn new pings
  for (const player of Object.values(state.players)) {
    if (player.pingCooldownSec > 0) {
      player.pingCooldownSec = Math.max(0, player.pingCooldownSec - dt);
    }

    const input = inputs[player.id];
    if (!input?.ping || !player.connected || player.pingCooldownSec > 0) continue;

    const kind =
      input.ping === "need_light" ? inferContextPingKind(state, player, map) : input.ping;
    const id = `ping-${state.nextEntitySeq++}`;
    state.pings.push({
      id,
      playerId: player.id,
      playerName: player.name,
      kind,
      x: player.x,
      y: player.y,
      ttlSec: PING_TTL_SEC,
    });
    player.pingCooldownSec = PING_COOLDOWN_SEC;

    if (state.pings.length > MAX_ACTIVE_PINGS) {
      state.pings.shift();
    }
  }
}
