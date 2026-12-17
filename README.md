# Blackout Crew

> **Play live:** https://blackout-crew.onrender.com (Health check: https://blackout-crew.onrender.com/health)

**Blackout Crew** is a 2–4 player real-time cooperative browser game. A crew of city utility specialists navigates a storm-blacked-out downtown district to restore **5 substations** before the shared city backup battery drains to 0%, while holding back shadow anomalies with directional floodlights.

## How to play

- **Players:** 2–4 players online in a shared real-time room. Create a room to get a 6-character **room code** and a one-click **Copy Invite Link** (`?room=CODE`) so friends can jump straight in. Players win or lose **together as a team**.
- **Objective:** Restore all **5 city substations** (3 standard fuse-and-wire substations + 2 two-player simultaneous Dual-Breaker substations) before the shared City Battery drops to 0%. Rounds take ~2–3 minutes and support a complete **Lobby → Play → Victory / Defeat → Play Again** loop.
- **Reconnection:** Closing or refreshing a tab preserves your seat for 30 seconds and automatically reconnects via `sessionStorage` token recovery.

### Crew Roles

| Role                    | Specialty                                                                                                  |
| ----------------------- | ---------------------------------------------------------------------------------------------------------- |
| **Floodlight Operator** | Sweeps a wide, long-range directional beam that freezes storm shadows solid in place                       |
| **Electrician**         | Carries replacement fuses from Fuse Depots and wires standard substations at 1.45× speed                   |
| **Relay Tech**          | Synchronizes paired Dual-Breaker switches faster, projects a team wiring aura, and wards off close shadows |

### Cooperative Mechanics

1. **Standard Substations (3):** Pick up a yellow replacement fuse at any **Fuse Depot**, install it into a blown substation, then hold `E` / `Space` to wire it to 100%. Wiring is interrupted if an unfrozen shadow touches you — rely on a Floodlight teammate for cover.
2. **Dual-Breaker Substations (2):** Require **two crew members standing on Switch A and Switch B simultaneously** while holding `E` / `Space` until the central sync meter reaches 100%.
3. **Storm Surges:** Periodic storm surges accelerate city battery drain and spawn additional shadows. Restoring a substation recharges the city backup battery by +12%.

### Controls

| Input                  | Action                                                            |
| ---------------------- | ----------------------------------------------------------------- |
| `WASD` or `Arrow` keys | Move through city streets                                         |
| `Mouse`                | Aim flashlight / floodlight beam                                  |
| `E` or `Space`         | Pick up fuse, install fuse, wire substation, or hold dual-breaker |
| `Q` or `Right-Click`   | Send contextual team ping (both teammates and bots respond)       |
| `H`                    | Toggle the in-game Controls & Cooperative Guide overlay           |

### Bots (Solo Testing & Partial Crews)

- Open seats in any room lobby can be filled with AI crewmates using the **`+ Add Bot`** and **`− Remove Bot`** controls (up to 4 total crew members). Bots automatically choose complementary roles so every crew has light cover and repair specialists.
- **Rule parity:** Every bot obeys the exact same rules as human players. Bot controllers (`server/src/bots/`) observe public game state and submit standard `PlayerInput` payloads through `BlackoutRoom.handlePlayerInput` — the exact same input gateway used by human WebSocket clients. Bots never mutate room state directly.

## Architecture

- **`shared/` (`@blackout-crew/shared`):** Pure deterministic game rules (map collision, movement, roles, fuse logistics, substation wiring, dual-breaker sync, directional light cone line-of-sight, shadow AI, battery drain, storm director, team pings, victory/defeat evaluation). Zero DOM or network dependencies.
- **`server/` (`@blackout-crew/server`):** Authoritative Colyseus + Express server running a fixed 20Hz simulation loop, room code registry (`/api/rooms/:code`), reconnection hold window, server-side bot controllers, static serving of the built client bundle, and `GET /health` (`200 OK` JSON with `activeRooms` and `uptimeSec`).
- **`client/` (`@blackout-crew/client`):** Vite + TypeScript HTML5 Canvas client with dynamic 2D darkness masking, directional light cones, smooth entity interpolation, contextual hints, procedural Web Audio SFX, lobby/debrief UI, and automatic reconnect.

## Development

Engineering standards, workflow rules, and repository conventions live in [`CLAUDE.md`](./CLAUDE.md) (see also [`AGENTS.md`](./AGENTS.md)). For an overview of automated quality gates, guardrails, and agent evaluations, see [`HARNESS.md`](./HARNESS.md).

```bash
npm install                   # Install dependencies and activate .githooks
npm run dev                   # Run server (port 3000) + Vite client (port 5173)
npm run build                 # Build shared, server, and client production bundles
npm run check                 # Run format:check, lint, build, typecheck, and Vitest suite
npm run test                  # Run all Vitest unit and integration tests
npm run evals                 # Run agent evaluation benchmarks under evals/
node scripts/verify-prod.mjs  # Boot built production server and verify /, /health, and /api/rooms
```
