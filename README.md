# Blackout Crew

**Blackout Crew** is a 2–4 player real-time cooperative browser game. A crew of utility specialists navigates a storm-blacked-out city district to restore five substations while holding back shadow anomalies before the district's backup battery drains.

## How to play

- **Players:** 2–4 players online in a shared real-time room (join via a **room code** or **shared invite link**). Players win or lose **together as a team**.
- **Objective:** Restore all 5 city substations before the backup power reserve drops to 0% (rounds last ~3 minutes). Complete loop: **Lobby → Play → Win / Lose → Play Again**.
- **Cooperation & Roles:**
  - **Floodlight Operator:** Sweeps a directional light beam to reveal hidden hazards and freeze shadow anomalies in place.
  - **Electrician:** Carries replacement fuses and repairs damaged substations (vulnerable while wiring — depends on the Floodlight Operator for cover).
  - **Dual-Breaker Sync:** High-voltage main breakers require **two players holding paired switches simultaneously** to re-energize a sector.
- **Controls:**
  - `WASD` or `Arrow` keys — Move around the district
  - `Mouse` — Aim flashlight / floodlight beam
  - `E` or `Space` — Pick up fuse, wire substation, or hold dual-breaker switch
  - `Q` or `Right Click` — Ping location for teammates
- **Bots:**
  - Empty seats in the lobby can be filled with computer-controlled **bots** using the **"Add Bot" / "Remove Bot"** controls in the lobby panel so the game can be played, tested, and demonstrated with fewer human players.
  - Every bot plays by the same rules as human players: bot controllers submit standard movement and action inputs through the same authoritative server input handler and never mutate game state directly.

## Development

Engineering standards, workflow rules, and repository conventions live in [`CLAUDE.md`](./CLAUDE.md) (see also [`AGENTS.md`](./AGENTS.md)). For an overview of automated quality gates, guardrails, and agent evaluations, see [`HARNESS.md`](./HARNESS.md).

```bash
npm install            # Install dependencies and configure git hooks
npm run check          # Run formatting, lint, typecheck, and unit tests
npm run test           # Run Vitest unit tests
npm run dev            # Start local development servers
```
