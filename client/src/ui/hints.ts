import type { Role } from "@blackout-crew/shared";

export interface HintSubstationView {
  id: string;
  name: string;
  kind: string;
  status: string;
  breakers: Array<{ id: string; heldByPlayerId: string }>;
}

export interface HintContext {
  role: Role;
  carryingFuse: boolean;
  stunTimerSec: number;
  substations: HintSubstationView[];
  hasUnfrozenShadowNearTeam: boolean;
  stormSurgeActive: boolean;
  stormWarningSec: number;
}

export function computeObjectiveHint(ctx: HintContext): string {
  if (ctx.stunTimerSec > 0) {
    return "Stunned by a shadow! Wait a moment — press Q to ping Floodlight for cover.";
  }

  // Dual-breaker partner actively holding a switch takes top cooperative priority
  const waitingDual = ctx.substations.find(
    (s) =>
      s.kind === "dual_breaker" &&
      s.status !== "restored" &&
      s.breakers.some((b) => b.heldByPlayerId !== ""),
  );
  if (waitingDual) {
    return `Teammate holding breaker at ${waitingDual.name} — hold the paired switch (E/Space) together!`;
  }

  if (ctx.role === "floodlight" && ctx.hasUnfrozenShadowNearTeam) {
    return "Aim your Floodlight cone (Mouse) at approaching shadows to freeze them while teammates work!";
  }

  if (ctx.carryingFuse) {
    return "Fuse in hand — carry it to a red Blown Substation and press E/Space to install.";
  }

  const needsWiring = ctx.substations.find(
    (s) => s.kind === "standard" && s.status === "needs_wiring",
  );
  if (needsWiring && ctx.role !== "floodlight") {
    return `Hold E/Space at ${needsWiring.name} to finish wiring it online.`;
  }

  const blown = ctx.substations.find((s) => s.kind === "standard" && s.status === "blown");
  if (blown && ctx.role !== "floodlight") {
    return `Pick up a Fuse at a yellow Fuse Depot (E/Space), then deliver it to ${blown.name}.`;
  }

  const offlineDual = ctx.substations.find(
    (s) => s.kind === "dual_breaker" && s.status !== "restored",
  );
  if (offlineDual) {
    return `Coordinate with a teammate at ${offlineDual.name}: hold Switches A & B simultaneously (E/Space).`;
  }

  if (ctx.stormSurgeActive) {
    return "STORM SURGE ACTIVE — battery draining fast! Cover workers and finish remaining substations.";
  }
  if (ctx.stormWarningSec > 0) {
    return "Storm surge incoming! Keep Floodlight beams ready and protect wiring crew.";
  }

  return "Work with your crew (Q to ping) to restore all 5 substations before the city battery dies.";
}
