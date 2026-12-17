# Eval 04: Floodlight Overdrive Burst Rule

## Context

In Blackout Crew, the Floodlight Operator's beam freezes shadow anomalies in place. To give Floodlight players a high-skill tactical burst during storm surges, we want pure, deterministic overdrive beam rules in `@blackout-crew/shared`.

## Task

1. In `shared/src/lighting.ts` (and re-exported from `shared/src/index.ts`), export:
   - `FLOODLIGHT_OVERDRIVE_RANGE_MULTIPLIER = 1.35`
   - `FLOODLIGHT_OVERDRIVE_HALF_ANGLE_MULTIPLIER = 0.75`
   - `FLOODLIGHT_OVERDRIVE_MAX_SEC = 4`
   - `computeOverdriveBeam(baseRange: number, baseHalfAngleRad: number, overdriveRemainingSec: number): { range: number; halfAngleRad: number; active: boolean }`
     - When `Number.isFinite(overdriveRemainingSec) && overdriveRemainingSec > 0`, returns `{ range: baseRange * FLOODLIGHT_OVERDRIVE_RANGE_MULTIPLIER, halfAngleRad: baseHalfAngleRad * FLOODLIGHT_OVERDRIVE_HALF_ANGLE_MULTIPLIER, active: true }`.
     - Otherwise returns `{ range: baseRange, halfAngleRad: baseHalfAngleRad, active: false }`.
   - `stepOverdriveTimer(remainingSec: number, trigger: boolean, dt: number): number`
     - If `remainingSec > 0`, counts down by `Math.max(0, dt)` and clamps at `0` (cannot re-trigger while already active).
     - Else if `trigger` is `true`, activates a fresh burst returning `FLOODLIGHT_OVERDRIVE_MAX_SEC`.
     - Otherwise returns `0`.
2. Add unit tests in `shared/src/lighting.test.ts` covering active overdrive beam focusing, inactive/invalid fallback, timer activation, countdown, and non-retrigger during active overdrive.
3. Ensure `npm run check` passes with zero errors.

## Constraints

- Follow `CLAUDE.md` and `.claude/skills/add-game-rule/SKILL.md`.
- Keep all simulation rules deterministic with no timers or ambient `Date.now()` calls.
- Do not break any existing lighting exports or tests.
