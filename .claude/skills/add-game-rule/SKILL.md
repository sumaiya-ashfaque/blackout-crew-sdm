---
name: add-game-rule
description: Test-driven workflow for adding or modifying a Blackout Crew cooperative game rule in shared/, server/, and bots/.
---

# Skill: Add a Blackout Crew Game Rule with TDD

Use this workflow when implementing any gameplay rule (e.g., substation repair progress, floodlight cone freeze, shadow movement, dual-breaker synchronization, battery drain, or win/lose conditions).

## Architectural invariants (from `CLAUDE.md`)

1. **Pure logic in `shared/`:** Rules must be pure functions operating on plain state objects with deterministic inputs (fixed `dt`, seeded RNG). No DOM, canvas, or Colyseus imports inside `shared/`.
2. **Server owns truth:** `server/src/rooms/BlackoutRoom.ts` delegates fixed-timestep simulation to `stepSimulation` in `shared/src/simulation.ts` and validates all incoming payloads inside `handlePlayerInput`. Clients only send input intents.
3. **Bot parity:** If the rule introduces a new player action or objective, bots under `server/src/bots/` must act on it by emitting the **exact same input intent** as human players—never by mutating state directly.

## Steps

1. **Write failing unit tests first (Red)**
   - Add deterministic tests in `shared/src/<module>.test.ts` covering:
     - Happy-path state transition
     - Boundary conditions (e.g., 0% battery, exact dual-breaker hold threshold, non-finite/negative inputs, simultaneous inputs)
     - Invalid or unauthorized input rejection
   - Run a fast targeted check with `npx vitest run shared/src/<module>.test.ts` and verify the new tests fail for the expected reason.

2. **Implement pure rule logic (Green)**
   - Implement the rule in `shared/src/<module>.ts` with strict TypeScript types (no `any`) and `NodeNext` `.js` relative import extensions.
   - Verify every new public constant, type, and function is re-exported from `shared/src/index.ts` (consumed as `@blackout-crew/shared` after `npm run build:shared`).
   - Run `npx vitest run shared/src/<module>.test.ts` until all unit tests pass.

3. **Wire into simulation or server handler (when applicable)**
   - For passive or tick-driven rules, wire the helper inside `shared/src/simulation.ts` (or the module's `step*` function) rather than editing `BlackoutRoom.ts` directly.
   - For rules adding new client commands or `PlayerInput` fields, sanitize inputs in `shared/src/validation.ts` and route them through `BlackoutRoom.handlePlayerInput`.
   - For standalone pure helper tasks with no room integration in scope, skip server edits rather than making speculative changes.

4. **Update bot decision policy (when applicable)**
   - If the rule adds a new interactive player action or objective, update `server/src/bots/` so bot teammates participate through standard `PlayerInput` intents.
   - Add or update a server test verifying bot inputs go through `handlePlayerInput` identically to human inputs.

5. **Format and run full gate**
   ```bash
   npm run format
   npm run check
   ```
   Fix every formatting, lint, workspace build, type, or test issue before committing.
