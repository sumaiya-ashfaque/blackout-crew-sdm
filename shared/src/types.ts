export type Role = "floodlight" | "electrician" | "relay";

export type RoomPhase = "lobby" | "playing" | "victory" | "defeat";

export type SubstationKind = "standard" | "dual_breaker";

export type SubstationStatus = "blown" | "needs_wiring" | "restored";

export type PingKind = "need_light" | "hold_breaker" | "fuse_here" | "danger";

export interface Vec2 {
  x: number;
  y: number;
}

export interface Rect {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  label?: string;
}

export interface FuseDepot {
  id: string;
  name: string;
  x: number;
  y: number;
  radius: number;
}

export interface BreakerPad {
  id: "A" | "B";
  x: number;
  y: number;
  radius: number;
  heldByPlayerId: string | null;
}

export interface SubstationState {
  id: string;
  name: string;
  kind: SubstationKind;
  x: number;
  y: number;
  radius: number;
  status: SubstationStatus;
  /** 0..100 wiring or dual-breaker sync percentage */
  progress: number;
  breakers?: [BreakerPad, BreakerPad];
}

export interface PlayerInput {
  /** -1..1 horizontal movement axis */
  moveX: number;
  /** -1..1 vertical movement axis */
  moveY: number;
  /** Aim angle in radians */
  aimAngle: number;
  /** True while holding E / Space to pick up fuse, wire, or hold breaker */
  interact: boolean;
  /** Optional one-shot ping trigger for this tick */
  ping?: PingKind | null;
}

export interface PlayerState {
  id: string;
  name: string;
  role: Role;
  isBot: boolean;
  isHost: boolean;
  ready: boolean;
  connected: boolean;
  x: number;
  y: number;
  radius: number;
  aimAngle: number;
  carryingFuse: boolean;
  stunTimerSec: number;
  pingCooldownSec: number;
  interactingSubstationId: string | null;
}

export interface ShadowState {
  id: string;
  x: number;
  y: number;
  radius: number;
  speed: number;
  frozen: boolean;
  frozenByPlayerId: string | null;
  targetPlayerId: string | null;
  attackCooldownSec: number;
}

export interface PingState {
  id: string;
  playerId: string;
  playerName: string;
  kind: PingKind;
  x: number;
  y: number;
  ttlSec: number;
}

export interface StormState {
  /** Seconds until next surge warning or surge end */
  nextSurgeInSec: number;
  warningSec: number;
  activeSec: number;
  surgeCount: number;
}

export interface PlayerStats {
  playerId: string;
  name: string;
  role: Role;
  isBot: boolean;
  fusesDelivered: number;
  wiringContribSec: number;
  shadowsFrozenSec: number;
  breakersSynced: number;
}

export interface MatchStats {
  elapsedSec: number;
  fusesInstalled: number;
  substationsRestored: number;
  dualBreakersSynced: number;
  shadowsFrozenSec: number;
  stormSurgesSurvived: number;
  perPlayer: Record<string, PlayerStats>;
}

export interface GameState {
  phase: RoomPhase;
  seed: number;
  tick: number;
  elapsedSec: number;
  batteryPct: number;
  players: Record<string, PlayerState>;
  substations: SubstationState[];
  shadows: ShadowState[];
  pings: PingState[];
  storm: StormState;
  stats: MatchStats;
  /** Monotonic counter for deterministic IDs */
  nextEntitySeq: number;
}

export const ROLES: readonly Role[] = ["floodlight", "electrician", "relay"] as const;
export const PING_KINDS: readonly PingKind[] = [
  "need_light",
  "hold_breaker",
  "fuse_here",
  "danger",
] as const;

export const PLAYER_RADIUS = 18;
export const SHADOW_RADIUS = 20;

export function createIdleInput(aimAngle = 0): PlayerInput {
  return {
    moveX: 0,
    moveY: 0,
    aimAngle,
    interact: false,
    ping: null,
  };
}

export function createDefaultStormState(): StormState {
  return {
    nextSurgeInSec: 36,
    warningSec: 0,
    activeSec: 0,
    surgeCount: 0,
  };
}

export function createEmptyMatchStats(): MatchStats {
  return {
    elapsedSec: 0,
    fusesInstalled: 0,
    substationsRestored: 0,
    dualBreakersSynced: 0,
    shadowsFrozenSec: 0,
    stormSurgesSurvived: 0,
    perPlayer: {},
  };
}
