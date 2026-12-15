---
name: add-game-rule
description: Test-driven workflow for adding or modifying a Blackout Crew cooperative game rule in shared/, server/, and bots/.
---

# Skill: Add a Blackout Crew Game Rule with TDD

Use this workflow when implementing any gameplay rule (e.g., substation repair progress, floodlight cone freeze, shadow movement, dual-breaker synchronization, battery drain, or win/lose conditions).

## Architectural invariants (from `CLAUDE.md`)

1. **Pure logic in `shared/`:** Rules must be pure functions operating on plain state objects with deterministic inputs (fixed `dt`, seeded RNG). No DOM, canvas, or Colyseus imports inside `shared/`.
2. **Server owns truth:** `server/` invokes pure `shared/` functions inside the room tick or input command handler. Clients only send input intents.
3. **Bot parity:** If the rule introduces a new player action or objective, bots under `server/src/bots/` must act on it by emitting the **exact same input intent** as human players—never by mutating state directly.

## Steps

1. **Write failing unit tests first (Red)**
   - Add deterministic tests in `shared/src/<module>.test.ts` covering:
     - Happy-path state transition
     - Boundary conditions (e.g., 0% battery, exact dual-breaker hold threshold, simultaneous inputs)
     - Invalid or unauthorized input rejection
   - Run `npm run test` and verify the new tests fail for the expected reason.

2. **Implement pure rule logic (Green)**
   - Implement the rule in `shared/src/<module>.ts` with strict TypeScript types (no `any`).
   - Run `npm run test` until all tests pass.

3. **Wire into authoritative server handler**
   - Call the pure `shared/` function from `server/` room tick or message handler.
   - Validate all client input payloads before passing them to rule logic.

4. **Update bot decision policy (when applicable)**
   - Update `server/src/bots/` so bot teammates can participate in the new mechanic through standard input intents.
   - Add or update a server test verifying bot inputs go through the same handler as human inputs.

5. **Run full gate**
   ```bash
   npm run check
   ```
   Fix every lint, formatting, type, or test issue before committing.
