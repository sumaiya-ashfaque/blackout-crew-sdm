import { applyBatteryRecharge, stepBatteryDrain } from "./battery.js";
import { stepDualBreakers } from "./breakers.js";
import { stepStormDirector } from "./director.js";
import { stepFuseInteractions } from "./fuses.js";
import {
  DOWNTOWN_DISTRICT,
  PLAYER_SPAWNS,
  createInitialSubstations,
  type DistrictMap,
} from "./map.js";
import { stepPlayerMovement } from "./movement.js";
import { stepPings } from "./pings.js";
import { createRng } from "./rng.js";
import { evaluateRoundOutcome } from "./round.js";
import { stepShadows } from "./shadows.js";
import { ensurePlayerStats } from "./stats.js";
import { stepSubstationWiring } from "./substations.js";
import {
  PLAYER_RADIUS,
  createDefaultStormState,
  createEmptyMatchStats,
  createIdleInput,
  type GameState,
  type PlayerInput,
  type PlayerState,
  type Role,
} from "./types.js";
import { sanitizePlayerInput } from "./validation.js";

export interface CrewMemberSeed {
  id: string;
  name: string;
  role: Role;
  isBot: boolean;
  isHost: boolean;
  connected?: boolean;
}

export interface StepEvents {
  fusesPickedUp: string[];
  fusesInstalled: Array<{ playerId: string; substationId: string }>;
  substationsRestored: string[];
  dualBreakersRestored: string[];
  stunnedPlayerIds: string[];
  surgeStarted: boolean;
  surgeEnded: boolean;
}

export function createPlayingState(
  crew: readonly CrewMemberSeed[],
  seed = 2026,
  map: DistrictMap = DOWNTOWN_DISTRICT,
): GameState {
  const players: Record<string, PlayerState> = {};
  const stats = createEmptyMatchStats();

  crew.forEach((member, idx) => {
    const spawn = map.spawnPoints[idx % map.spawnPoints.length] ?? PLAYER_SPAWNS[0]!;
    const player: PlayerState = {
      id: member.id,
      name: member.name,
      role: member.role,
      isBot: member.isBot,
      isHost: member.isHost,
      ready: true,
      connected: member.connected ?? true,
      x: spawn.x,
      y: spawn.y,
      radius: PLAYER_RADIUS,
      aimAngle: 0,
      carryingFuse: false,
      stunTimerSec: 0,
      pingCooldownSec: 0,
      interactingSubstationId: null,
    };
    players[player.id] = player;
    ensurePlayerStats(stats, player);
  });

  const state: GameState = {
    phase: "playing",
    seed,
    tick: 0,
    elapsedSec: 0,
    batteryPct: 100,
    players,
    substations: createInitialSubstations(),
    shadows: [],
    pings: [],
    storm: createDefaultStormState(),
    stats,
    nextEntitySeq: 1,
  };

  // Seed initial storm shadows deterministically
  const rng = createRng(seed);
  stepStormDirector(state, rng, 0, map);
  state.seed = rng.getState();

  return state;
}

export function stepSimulation(
  state: GameState,
  rawInputs: Record<string, Partial<PlayerInput> | undefined>,
  dt: number,
  map: DistrictMap = DOWNTOWN_DISTRICT,
): StepEvents {
  const emptyEvents: StepEvents = {
    fusesPickedUp: [],
    fusesInstalled: [],
    substationsRestored: [],
    dualBreakersRestored: [],
    stunnedPlayerIds: [],
    surgeStarted: false,
    surgeEnded: false,
  };

  if (state.phase !== "playing" || dt <= 0) {
    return emptyEvents;
  }

  state.tick += 1;
  state.elapsedSec += dt;
  state.stats.elapsedSec = state.elapsedSec;

  const cleanInputs: Record<string, PlayerInput> = {};
  for (const player of Object.values(state.players)) {
    ensurePlayerStats(state.stats, player);
    const raw = rawInputs[player.id];
    cleanInputs[player.id] = raw ? sanitizePlayerInput(raw) : createIdleInput(player.aimAngle);
  }

  for (const player of Object.values(state.players)) {
    stepPlayerMovement(player, cleanInputs[player.id]!, dt, map);
  }

  const fuseRes = stepFuseInteractions(state, cleanInputs, map);
  const wiredRestored = stepSubstationWiring(state, cleanInputs, dt);
  const breakerRestored = stepDualBreakers(state, cleanInputs, dt);

  const totalRestoredThisTick = wiredRestored.length + breakerRestored.length;
  applyBatteryRecharge(state, totalRestoredThisTick);
  stepBatteryDrain(state, dt);

  const rng = createRng(state.seed ^ (state.tick * 2654435761));
  const directorRes = stepStormDirector(state, rng, dt, map);
  state.seed = rng.getState();

  const shadowRes = stepShadows(state, dt, map);
  stepPings(state, cleanInputs, dt, map);
  evaluateRoundOutcome(state);

  return {
    fusesPickedUp: fuseRes.pickedUp,
    fusesInstalled: fuseRes.installed,
    substationsRestored: wiredRestored,
    dualBreakersRestored: breakerRestored,
    stunnedPlayerIds: shadowRes.stunnedPlayerIds,
    surgeStarted: directorRes.surgeStarted,
    surgeEnded: directorRes.surgeEnded,
  };
}
