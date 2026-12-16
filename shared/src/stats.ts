import type { GameState, MatchStats, PlayerState, PlayerStats } from "./types.js";

export type MissionGrade = "S" | "A" | "B" | "C" | "F";

export interface MissionSummary {
  won: boolean;
  grade: MissionGrade;
  batteryPct: number;
  elapsedSec: number;
  substationsRestored: number;
  totalSubstations: number;
  fusesInstalled: number;
  dualBreakersSynced: number;
  shadowsFrozenSec: number;
  stormSurgesSurvived: number;
  crew: PlayerStats[];
}

export function ensurePlayerStats(stats: MatchStats, player: PlayerState): PlayerStats {
  let entry = stats.perPlayer[player.id];
  if (!entry) {
    entry = {
      playerId: player.id,
      name: player.name,
      role: player.role,
      isBot: player.isBot,
      fusesDelivered: 0,
      wiringContribSec: 0,
      shadowsFrozenSec: 0,
      breakersSynced: 0,
    };
    stats.perPlayer[player.id] = entry;
  } else {
    entry.name = player.name;
    entry.role = player.role;
    entry.isBot = player.isBot;
  }
  return entry;
}

export function computeMissionGrade(
  won: boolean,
  batteryPct: number,
  elapsedSec: number,
): MissionGrade {
  if (!won) return "F";
  if (batteryPct >= 60 && elapsedSec <= 150) return "S";
  if (batteryPct >= 35) return "A";
  if (batteryPct >= 15) return "B";
  return "C";
}

export function buildMissionSummary(state: GameState): MissionSummary {
  const won = state.phase === "victory";
  const restored = state.substations.filter((s) => s.status === "restored").length;
  return {
    won,
    grade: computeMissionGrade(won, state.batteryPct, state.elapsedSec),
    batteryPct: Math.round(state.batteryPct * 10) / 10,
    elapsedSec: Math.round(state.elapsedSec * 10) / 10,
    substationsRestored: restored,
    totalSubstations: state.substations.length,
    fusesInstalled: state.stats.fusesInstalled,
    dualBreakersSynced: state.stats.dualBreakersSynced,
    shadowsFrozenSec: Math.round(state.stats.shadowsFrozenSec * 10) / 10,
    stormSurgesSurvived: state.stats.stormSurgesSurvived,
    crew: Object.values(state.stats.perPlayer),
  };
}
