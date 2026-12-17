import {
  DOWNTOWN_DISTRICT,
  FIXED_DT_SEC,
  MAX_PLAYERS,
  MIN_PLAYERS,
  PLAYER_RADIUS,
  PLAYER_SPAWNS,
  buildMissionSummary,
  createIdleInput,
  createPlayingState,
  isValidRole,
  pickComplementaryRole,
  sanitizePlayerInput,
  sanitizePlayerName,
  stepSimulation,
  type GameState,
  type PlayerInput,
  type PlayerState,
  type Role,
} from "@blackout-crew/shared";
import { Client, Room } from "colyseus";
import { computeBotInput } from "../bots/botController.js";
import { createBotPlayer, findRemovableBotId } from "../bots/botSeats.js";
import { SlidingWindowRateLimiter } from "../rateLimiter.js";
import type { RoomCodeRegistry } from "../roomRegistry.js";
import {
  BlackoutRoomState,
  PlayerSchema,
  syncGameStateToSchema,
} from "../schema/BlackoutRoomState.js";

export interface BlackoutRoomOptions {
  registry?: RoomCodeRegistry;
  seed?: number;
  reconnectTimeoutSec?: number;
}

export interface JoinOptions {
  name?: string;
  role?: Role;
}

export class BlackoutRoom extends Room<{ state: BlackoutRoomState }> {
  private registry: RoomCodeRegistry | null = null;
  private reconnectTimeoutSec = 30;
  private baseSeed = 2026;
  private roundCounter = 0;
  private botSeq = 1;
  private lobbyPlayers: Record<string, PlayerState> = {};
  private sim: GameState | null = null;
  private pendingInputs: Record<string, PlayerInput> = {};
  private readonly inputLimiter = new SlidingWindowRateLimiter(120, 1000);
  private readonly actionLimiter = new SlidingWindowRateLimiter(20, 1000);

  override onCreate(options: BlackoutRoomOptions = {}): void {
    this.maxClients = MAX_PLAYERS;
    this.registry = options.registry ?? null;
    this.reconnectTimeoutSec = options.reconnectTimeoutSec ?? 30;
    this.baseSeed = options.seed ?? Math.floor(Date.now() % 1_000_000);

    const state = new BlackoutRoomState();
    const roomCode = this.registry
      ? this.registry.register(this.roomId)
      : this.roomId.slice(0, 6).toUpperCase();
    state.roomCode = roomCode;
    state.phase = "lobby";
    this.setState(state);
    void this.setMetadata({ roomCode, phase: "lobby" });

    this.onMessage("select_role", (client, payload: { role?: unknown }) => {
      if (!this.actionLimiter.allow(client.sessionId)) return;
      if (this.state.phase !== "lobby") return;
      if (!isValidRole(payload?.role)) return;
      const p = this.lobbyPlayers[client.sessionId];
      if (!p) return;
      p.role = payload.role;
      this.syncLobbyToSchema();
    });

    this.onMessage("toggle_ready", (client, payload?: { ready?: boolean }) => {
      if (!this.actionLimiter.allow(client.sessionId)) return;
      if (this.state.phase !== "lobby") return;
      const p = this.lobbyPlayers[client.sessionId];
      if (!p) return;
      p.ready = typeof payload?.ready === "boolean" ? payload.ready : !p.ready;
      this.syncLobbyToSchema();
    });

    this.onMessage("add_bot", (client) => {
      if (!this.actionLimiter.allow(client.sessionId)) return;
      if (this.state.phase !== "lobby") return;
      if (!this.lobbyPlayers[client.sessionId]) return;
      const bot = createBotPlayer(this.lobbyPlayers, this.botSeq++);
      if (!bot) return;
      this.lobbyPlayers[bot.id] = bot;
      this.syncLobbyToSchema();
    });

    this.onMessage("remove_bot", (client, payload?: { botId?: string }) => {
      if (!this.actionLimiter.allow(client.sessionId)) return;
      if (this.state.phase !== "lobby") return;
      if (!this.lobbyPlayers[client.sessionId]) return;
      const targetId = findRemovableBotId(this.lobbyPlayers, payload?.botId);
      if (!targetId) return;
      delete this.lobbyPlayers[targetId];
      this.syncLobbyToSchema();
    });

    this.onMessage("start_game", (client) => {
      if (!this.actionLimiter.allow(client.sessionId)) return;
      if (this.state.phase !== "lobby") return;
      const p = this.lobbyPlayers[client.sessionId];
      if (!p || !p.isHost) return;
      this.startRound();
    });

    this.onMessage("input", (client, rawInput: unknown) => {
      if (!this.inputLimiter.allow(client.sessionId)) return;
      this.handlePlayerInput(client.sessionId, rawInput);
    });

    this.onMessage("play_again", (client) => {
      if (!this.actionLimiter.allow(client.sessionId)) return;
      if (this.state.phase !== "victory" && this.state.phase !== "defeat") return;
      if (!this.lobbyPlayers[client.sessionId]) return;
      this.startRound();
    });

    this.onMessage("return_to_lobby", (client) => {
      if (!this.actionLimiter.allow(client.sessionId)) return;
      if (this.state.phase !== "victory" && this.state.phase !== "defeat") return;
      if (!this.lobbyPlayers[client.sessionId]) return;
      this.sim = null;
      this.pendingInputs = {};
      this.state.phase = "lobby";
      this.state.summaryJson = "";
      this.state.shadows.clear();
      this.state.pings.clear();
      this.state.substations.clear();
      for (const member of Object.values(this.lobbyPlayers)) {
        member.carryingFuse = false;
        member.stunTimerSec = 0;
        member.interactingSubstationId = null;
        member.ready = member.isBot || member.isHost;
      }
      this.syncLobbyToSchema();
      void this.setMetadata({ roomCode: this.state.roomCode, phase: "lobby" });
    });

    this.setSimulationInterval(() => {
      this.stepAuthoritativeTick(FIXED_DT_SEC);
    }, FIXED_DT_SEC * 1000);
  }

  override onJoin(client: Client, options: JoinOptions = {}): void {
    // If room is full in lobby only because of bots, free one bot seat for the joining human
    if (this.state.phase === "lobby" && Object.keys(this.lobbyPlayers).length >= MAX_PLAYERS) {
      const botId = findRemovableBotId(this.lobbyPlayers);
      if (botId) {
        delete this.lobbyPlayers[botId];
      }
    }

    if (Object.keys(this.lobbyPlayers).length >= MAX_PLAYERS) {
      client.leave(4000, "Room is full");
      return;
    }

    const existing = Object.values(this.lobbyPlayers);
    const hasHumanHost = existing.some((p) => !p.isBot && p.isHost);
    const chosenRole = isValidRole(options.role)
      ? options.role
      : pickComplementaryRole(existing.map((p) => p.role));
    const spawn = PLAYER_SPAWNS[existing.length % PLAYER_SPAWNS.length] ?? PLAYER_SPAWNS[0]!;
    const name = sanitizePlayerName(options.name, `Crew-${existing.length + 1}`);

    const player: PlayerState = {
      id: client.sessionId,
      name,
      role: chosenRole,
      isBot: false,
      isHost: !hasHumanHost,
      ready: !hasHumanHost,
      connected: true,
      x: spawn.x,
      y: spawn.y,
      radius: PLAYER_RADIUS,
      aimAngle: 0,
      carryingFuse: false,
      stunTimerSec: 0,
      pingCooldownSec: 0,
      interactingSubstationId: null,
    };

    this.lobbyPlayers[player.id] = player;
    if (this.sim && this.state.phase === "playing") {
      this.sim.players[player.id] = { ...player };
      syncGameStateToSchema(this.sim, this.state);
    } else {
      this.syncLobbyToSchema();
    }
  }

  override async onLeave(client: Client, code?: number): Promise<void> {
    const consented = code === 4000 || code === 1000;
    const lobbyP = this.lobbyPlayers[client.sessionId];
    const simP = this.sim?.players[client.sessionId];

    if (lobbyP) lobbyP.connected = false;
    if (simP) simP.connected = false;
    this.syncCurrentState();

    if (!consented && this.reconnectTimeoutSec > 0 && lobbyP) {
      try {
        await this.allowReconnection(client, this.reconnectTimeoutSec);
        if (this.lobbyPlayers[client.sessionId]) {
          this.lobbyPlayers[client.sessionId]!.connected = true;
        }
        if (this.sim?.players[client.sessionId]) {
          this.sim.players[client.sessionId]!.connected = true;
        }
        this.syncCurrentState();
        return;
      } catch {
        // Reconnection window expired — fall through and clean up seat
      }
    }

    delete this.lobbyPlayers[client.sessionId];
    if (this.sim) {
      delete this.sim.players[client.sessionId];
    }
    delete this.pendingInputs[client.sessionId];
    this.inputLimiter.clear(client.sessionId);
    this.actionLimiter.clear(client.sessionId);

    this.ensureHumanHost();
    this.syncCurrentState();
  }

  override onDispose(): void {
    this.registry?.unregister(this.roomId);
  }

  /**
   * Single authoritative input gateway used identically by human WebSocket clients and bot controllers.
   */
  public handlePlayerInput(playerId: string, rawInput: unknown): void {
    if (!this.sim || this.sim.phase !== "playing") return;
    if (!this.sim.players[playerId]) return;

    const clean = sanitizePlayerInput(rawInput);
    const prev = this.pendingInputs[playerId];
    // Preserve one-shot ping until consumed on next simulation tick
    if (!clean.ping && prev?.ping) {
      clean.ping = prev.ping;
    }
    this.pendingInputs[playerId] = clean;
  }

  public startRound(): boolean {
    const crew = Object.values(this.lobbyPlayers).filter((p) => p.connected || p.isBot);
    if (crew.length < MIN_PLAYERS) {
      return false;
    }

    this.roundCounter += 1;
    this.pendingInputs = {};
    this.sim = createPlayingState(
      crew.map((p) => ({
        id: p.id,
        name: p.name,
        role: p.role,
        isBot: p.isBot,
        isHost: p.isHost,
        connected: p.connected,
      })),
      this.baseSeed + this.roundCounter * 97,
      DOWNTOWN_DISTRICT,
    );
    this.state.summaryJson = "";
    syncGameStateToSchema(this.sim, this.state);
    void this.setMetadata({ roomCode: this.state.roomCode, phase: "playing" });
    return true;
  }

  public stepAuthoritativeTick(dt: number): void {
    if (!this.sim || this.sim.phase !== "playing") return;

    // Bots compute standard PlayerInputs and route strictly through handlePlayerInput
    for (const player of Object.values(this.sim.players)) {
      if (!player.isBot) continue;
      const botInput = computeBotInput(this.sim, player.id, DOWNTOWN_DISTRICT);
      this.handlePlayerInput(player.id, botInput);
    }

    const tickInputs: Record<string, PlayerInput> = {};
    for (const player of Object.values(this.sim.players)) {
      const buffered = this.pendingInputs[player.id];
      tickInputs[player.id] = buffered ?? createIdleInput(player.aimAngle);
      if (buffered?.ping) {
        buffered.ping = null;
      }
    }

    const events = stepSimulation(this.sim, tickInputs, dt, DOWNTOWN_DISTRICT);
    syncGameStateToSchema(this.sim, this.state);

    if (
      events.fusesPickedUp.length > 0 ||
      events.fusesInstalled.length > 0 ||
      events.substationsRestored.length > 0 ||
      events.dualBreakersRestored.length > 0 ||
      events.stunnedPlayerIds.length > 0 ||
      events.surgeStarted
    ) {
      this.broadcast("sfx_events", events);
    }

    if (this.state.phase === "victory" || this.state.phase === "defeat") {
      this.state.summaryJson = JSON.stringify(buildMissionSummary(this.sim));
      void this.setMetadata({ roomCode: this.state.roomCode, phase: this.state.phase });
    }
  }

  private ensureHumanHost(): void {
    const humans = Object.values(this.lobbyPlayers).filter((p) => !p.isBot);
    if (humans.length === 0) return;
    if (humans.some((h) => h.isHost)) return;
    humans[0]!.isHost = true;
    humans[0]!.ready = true;
    if (this.sim?.players[humans[0]!.id]) {
      this.sim.players[humans[0]!.id]!.isHost = true;
    }
  }

  private syncCurrentState(): void {
    if (this.sim) {
      syncGameStateToSchema(this.sim, this.state);
    } else {
      this.syncLobbyToSchema();
    }
  }

  private syncLobbyToSchema(): void {
    for (const key of this.state.players.keys()) {
      if (!this.lobbyPlayers[key]) {
        this.state.players.delete(key);
      }
    }
    for (const p of Object.values(this.lobbyPlayers)) {
      let ps = this.state.players.get(p.id);
      if (!ps) {
        ps = new PlayerSchema();
        ps.id = p.id;
        this.state.players.set(p.id, ps);
      }
      ps.name = p.name;
      ps.role = p.role;
      ps.isBot = p.isBot;
      ps.isHost = p.isHost;
      ps.ready = p.ready;
      ps.connected = p.connected;
      ps.x = p.x;
      ps.y = p.y;
      ps.aimAngle = p.aimAngle;
      ps.carryingFuse = p.carryingFuse;
      ps.stunTimerSec = p.stunTimerSec;
      ps.interactingSubstationId = p.interactingSubstationId ?? "";
    }
  }
}
