import { buildMissionSummary, type MissionSummary } from "./stats.js";
import type { GameState, RoomPhase } from "./types.js";

export function evaluateRoundOutcome(state: GameState): {
  phase: RoomPhase;
  ended: boolean;
  summary: MissionSummary | null;
} {
  if (state.phase !== "playing") {
    return {
      phase: state.phase,
      ended: state.phase === "victory" || state.phase === "defeat",
      summary:
        state.phase === "victory" || state.phase === "defeat" ? buildMissionSummary(state) : null,
    };
  }

  const allRestored =
    state.substations.length > 0 && state.substations.every((s) => s.status === "restored");

  if (allRestored) {
    state.phase = "victory";
    return { phase: "victory", ended: true, summary: buildMissionSummary(state) };
  }

  if (state.batteryPct <= 0) {
    state.batteryPct = 0;
    state.phase = "defeat";
    return { phase: "defeat", ended: true, summary: buildMissionSummary(state) };
  }

  return { phase: "playing", ended: false, summary: null };
}
