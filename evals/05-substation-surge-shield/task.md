# Eval 05: Substation Surge Protection Rule

## Context

In Blackout Crew, restoring substations gradually stabilizes the city power grid. Once a crew restores at least three substations, the grid should engage a surge protection shield that dampens battery drain during active storm surges.

## Task

1. In `shared/src/battery.ts` (and re-exported from `shared/src/index.ts`), export:
   - `SURGE_SHIELD_MIN_RESTORED = 3`
   - `SURGE_SHIELD_DAMPENING_FACTOR = 0.7`
   - `hasSurgeShield(restoredSubstations: number): boolean`
     - Returns `true` when `Number.isFinite(restoredSubstations) && restoredSubstations >= SURGE_SHIELD_MIN_RESTORED`, otherwise `false`.
   - `computeShieldedBatteryDrainPerSec(offlineSubstations: number, restoredSubstations: number, stormSurgeActive: boolean): number`
     - Starts from `computeBatteryDrainPerSec(offlineSubstations, stormSurgeActive)`.
     - If `stormSurgeActive && hasSurgeShield(restoredSubstations)`, multiplies the drain rate by `SURGE_SHIELD_DAMPENING_FACTOR`.
     - Otherwise returns the base drain rate unchanged.
2. Add unit tests in `shared/src/battery.test.ts` covering `< 3` vs `>= 3` restored substations both during and outside storm surges.
3. Ensure `npm run check` passes with zero errors.

## Constraints

- Follow `CLAUDE.md` and `.claude/skills/add-game-rule/SKILL.md`.
- Do not change the behavior of existing `computeBatteryDrainPerSec` or break any existing battery tests.
