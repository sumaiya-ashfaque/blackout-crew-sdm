import type { Role } from "./types.js";

export interface RoleSpec {
  role: Role;
  label: string;
  tagline: string;
  moveSpeed: number;
  fuseCarrySpeedMultiplier: number;
  beamRange: number;
  beamHalfAngleRad: number;
  beamFreezesShadows: boolean;
  /** Substation repair rate in percentage points per second */
  repairRatePerSec: number;
  /** Bonus repair aura granted to nearby teammates */
  assistAuraBonusPerSec: number;
  assistAuraRadius: number;
  /** Multiplier applied while holding a dual-breaker pad */
  breakerSyncFactor: number;
}

export const ROLE_SPECS: Record<Role, RoleSpec> = {
  floodlight: {
    role: "floodlight",
    label: "Floodlight",
    tagline: "Wide high-power beam freezes shadow anomalies and lights dark streets.",
    moveSpeed: 210,
    fuseCarrySpeedMultiplier: 0.85,
    beamRange: 350,
    beamHalfAngleRad: 0.48,
    beamFreezesShadows: true,
    repairRatePerSec: 13,
    assistAuraBonusPerSec: 0,
    assistAuraRadius: 0,
    breakerSyncFactor: 1.0,
  },
  electrician: {
    role: "electrician",
    label: "Electrician",
    tagline: "Hauls replacement fuses at full speed and wires substations rapidly.",
    moveSpeed: 225,
    fuseCarrySpeedMultiplier: 1.0,
    beamRange: 140,
    beamHalfAngleRad: 0.36,
    beamFreezesShadows: false,
    repairRatePerSec: 28,
    assistAuraBonusPerSec: 0,
    assistAuraRadius: 0,
    breakerSyncFactor: 1.0,
  },
  relay: {
    role: "relay",
    label: "Relay Tech",
    tagline: "Boosts nearby repair speed, syncs dual-breakers faster, and wards shadows.",
    moveSpeed: 230,
    fuseCarrySpeedMultiplier: 0.94,
    beamRange: 205,
    beamHalfAngleRad: 0.42,
    beamFreezesShadows: true,
    repairRatePerSec: 20,
    assistAuraBonusPerSec: 8,
    assistAuraRadius: 140,
    breakerSyncFactor: 1.35,
  },
};

export function getRoleSpec(role: Role): RoleSpec {
  return ROLE_SPECS[role];
}

/**
 * Pick the most helpful complementary role given roles already present in a lobby.
 * Guarantees at least one Floodlight and one Electrician in any 2+ player crew.
 */
export function pickComplementaryRole(existingRoles: readonly Role[]): Role {
  const counts: Record<Role, number> = {
    floodlight: 0,
    electrician: 0,
    relay: 0,
  };
  for (const r of existingRoles) {
    counts[r] += 1;
  }

  if (counts.floodlight === 0) return "floodlight";
  if (counts.electrician === 0) return "electrician";
  if (counts.relay === 0) return "relay";
  return counts.electrician <= counts.floodlight ? "electrician" : "floodlight";
}
