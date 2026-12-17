import {
  DOWNTOWN_DISTRICT,
  type MissionSummary,
  type Role,
  type StepEvents,
} from "@blackout-crew/shared";
import type { Room } from "@colyseus/sdk";
import { ProceduralSfx } from "./audio/sfx.js";
import { InputController } from "./input/inputController.js";
import { createColyseusClient } from "./net/client.js";
import {
  copyTextToClipboard,
  createShareableInviteLink,
  getInviteRoomCodeFromUrl,
  lookupRoomByCode,
} from "./net/invite.js";
import {
  clearReconnectSession,
  loadReconnectSession,
  saveReconnectSession,
} from "./net/reconnect.js";
import { drawDualBreakerSubstations } from "./render/breakerRenderer.js";
import { computeCameraState, screenToWorld, type CameraState } from "./render/camera.js";
import {
  drawOffscreenIndicators,
  drawWorldPings,
  type OffscreenTarget,
} from "./render/indicatorRenderer.js";
import {
  computeNearbyInteractPrompt,
  drawInteractPrompt,
} from "./render/interactPromptRenderer.js";
import { EntityInterpolator } from "./render/interpolator.js";
import { DynamicLightingRenderer } from "./render/lightingRenderer.js";
import { drawDistrictMap, drawStormRain } from "./render/mapRenderer.js";
import { drawTacticalMinimap } from "./render/minimapRenderer.js";
import { drawPlayers, type RenderPlayerView } from "./render/playerRenderer.js";
import { drawShadows, type RenderShadowView } from "./render/shadowRenderer.js";
import { drawStandardSubstations } from "./render/substationRenderer.js";
import "./styles/main.css";
import { renderControlsOverlayHtml } from "./ui/controlsOverlay.js";
import { renderEndgameHtml } from "./ui/endgame.js";
import { computeObjectiveHint } from "./ui/hints.js";
import { renderHudActionsHtml, renderHudBannersHtml, renderHudStatusHtml } from "./ui/hud.js";
import { renderLandingHtml, renderRoomLobbyHtml, type LobbyPlayerView } from "./ui/lobby.js";

interface SyncedBreaker {
  id: string;
  x: number;
  y: number;
  radius: number;
  heldByPlayerId: string;
}

interface SyncedSubstation {
  id: string;
  name: string;
  kind: string;
  x: number;
  y: number;
  radius: number;
  status: string;
  progress: number;
  breakers: Iterable<SyncedBreaker>;
}

interface SyncedPlayer {
  id: string;
  name: string;
  role: string;
  isBot: boolean;
  isHost: boolean;
  ready: boolean;
  connected: boolean;
  x: number;
  y: number;
  aimAngle: number;
  carryingFuse: boolean;
  stunTimerSec: number;
  interactingSubstationId: string;
}

interface SyncedShadow {
  id: string;
  x: number;
  y: number;
  radius: number;
  frozen: boolean;
}

interface SyncedPing {
  id: string;
  playerId: string;
  playerName: string;
  kind: string;
  x: number;
  y: number;
  ttlSec: number;
}

interface SyncedRoomState {
  roomCode: string;
  phase: string;
  tick: number;
  elapsedSec: number;
  batteryPct: number;
  summaryJson: string;
  players: { forEach(cb: (value: SyncedPlayer, key: string) => void): void };
  substations: Iterable<SyncedSubstation>;
  shadows: Iterable<SyncedShadow>;
  pings: Iterable<SyncedPing>;
  storm: { nextSurgeInSec: number; warningSec: number; activeSec: number; surgeCount: number };
}

class BlackoutCrewApp {
  private readonly root: HTMLDivElement;
  private readonly client = createColyseusClient();
  private readonly input = new InputController();
  private readonly interpolator = new EntityInterpolator();
  private readonly lighting = new DynamicLightingRenderer();
  private readonly sfx = new ProceduralSfx();

  private room: Room<SyncedRoomState> | null = null;
  private playerName = `Crew-${Math.floor(10 + Math.random() * 89)}`;
  private joinCodeInput = "";
  private statusMessage = "";
  private errorMessage = "";
  private copiedLink = false;
  private busy = false;
  private reconnecting = false;
  private showHelp = false;
  private lastPhase = "";

  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private hudRoot: HTMLDivElement | null = null;
  private hudStatusRoot: HTMLDivElement | null = null;
  private hudActionsRoot: HTMLDivElement | null = null;
  private hudBannersRoot: HTMLDivElement | null = null;
  private hudHintRoot: HTMLDivElement | null = null;
  private overlayRoot: HTMLDivElement | null = null;
  private lastHudStatusHtml = "";
  private lastHudActionsHtml = "";
  private lastHudBannersHtml = "";
  private lastHudHintText = "";
  private camera: CameraState = computeCameraState(800, 520, 1280, 720);

  private rafId: number | null = null;
  private inputTimer: number | null = null;
  private lastFrameMs = 0;
  private lastHudUpdateMs = 0;

  constructor(root: HTMLDivElement) {
    this.root = root;
    const savedName =
      typeof localStorage !== "undefined" ? localStorage.getItem("blackout_name") : null;
    if (savedName) this.playerName = savedName;

    window.addEventListener("keydown", (e) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.code === "KeyH" && this.room && this.room.state?.phase === "playing") {
        this.showHelp = !this.showHelp;
        this.renderOverlays();
      } else if (e.code === "Escape" && this.showHelp) {
        this.showHelp = false;
        this.renderOverlays();
      }
    });

    window.addEventListener("resize", () => this.resizeCanvas());

    void this.bootstrap();
  }

  private async bootstrap(): Promise<void> {
    const inviteCode = getInviteRoomCodeFromUrl();
    if (inviteCode) {
      this.joinCodeInput = inviteCode;
    }

    // Attempt seamless automatic reconnection if a recent token exists in sessionStorage
    const saved = loadReconnectSession();
    if (saved) {
      this.busy = true;
      this.reconnecting = true;
      this.statusMessage = `Reconnecting to room ${saved.roomCode}...`;
      this.renderScreen();
      try {
        const room = (await this.client.reconnect(
          saved.reconnectionToken,
        )) as Room<SyncedRoomState>;
        this.reconnecting = false;
        this.busy = false;
        this.statusMessage = "";
        this.attachRoom(room);
        return;
      } catch {
        clearReconnectSession();
        this.reconnecting = false;
        this.busy = false;
        this.statusMessage = "";
      }
    }

    // If opened via shared invite link (?room=CODE), auto-join the room immediately
    if (inviteCode) {
      await this.joinByCode(inviteCode);
      return;
    }

    this.renderScreen();
  }

  private async createRoom(): Promise<void> {
    this.busy = true;
    this.errorMessage = "";
    this.statusMessage = "Creating cooperative room...";
    this.saveName();
    this.renderScreen();

    try {
      const room = (await this.client.create("blackout", {
        name: this.playerName,
      })) as Room<SyncedRoomState>;
      this.busy = false;
      this.statusMessage = "";
      this.attachRoom(room);
    } catch (err) {
      this.busy = false;
      this.statusMessage = "";
      this.errorMessage = `Unable to create room: ${err instanceof Error ? err.message : String(err)}`;
      this.renderScreen();
    }
  }

  private async joinByCode(rawCode: string): Promise<void> {
    this.busy = true;
    this.errorMessage = "";
    this.statusMessage = `Joining room ${rawCode.trim().toUpperCase()}...`;
    this.saveName();
    this.renderScreen();

    const lookup = await lookupRoomByCode(rawCode);
    if (!lookup.ok || !lookup.roomId) {
      this.busy = false;
      this.statusMessage = "";
      this.errorMessage = lookup.error ?? "Room not found.";
      this.renderScreen();
      return;
    }

    try {
      const room = (await this.client.joinById(lookup.roomId, {
        name: this.playerName,
      })) as Room<SyncedRoomState>;
      this.busy = false;
      this.statusMessage = "";
      this.attachRoom(room);
    } catch (err) {
      this.busy = false;
      this.statusMessage = "";
      this.errorMessage = `Unable to join room: ${err instanceof Error ? err.message : String(err)}`;
      this.renderScreen();
    }
  }

  private attachRoom(room: Room<SyncedRoomState>): void {
    this.room = room;
    this.lastPhase = "";
    this.interpolator.clear();
    this.errorMessage = "";

    const updateSavedToken = () => {
      const code = room.state?.roomCode;
      if (code && room.reconnectionToken) {
        saveReconnectSession({ roomCode: code, reconnectionToken: room.reconnectionToken });
        const url = new URL(window.location.href);
        url.searchParams.set("room", code);
        window.history.replaceState({}, "", url.toString());
      }
    };

    room.onStateChange(() => {
      updateSavedToken();
      this.onRoomStateUpdated();
    });

    room.onMessage("sfx_events", (events: StepEvents) => {
      if (events.dualBreakersRestored.length > 0) this.sfx.play("breaker_locked");
      else if (events.substationsRestored.length > 0) this.sfx.play("substation_restored");
      else if (events.fusesInstalled.length > 0) this.sfx.play("fuse_install");
      else if (events.fusesPickedUp.length > 0) this.sfx.play("fuse_pickup");
      if (events.stunnedPlayerIds.length > 0) this.sfx.play("player_stunned");
      if (events.surgeStarted) this.sfx.play("surge");
    });

    room.onDrop(() => {
      this.reconnecting = true;
      this.renderHud();
    });

    room.onReconnect(() => {
      this.reconnecting = false;
      updateSavedToken();
      this.renderHud();
    });

    room.onLeave((code) => {
      if (this.room !== room) return;
      const intentional = code === 4000 || code === 1000;
      this.stopLoops();
      this.room = null;
      if (intentional) {
        clearReconnectSession();
        this.renderScreen();
      } else {
        void this.attemptAutoReconnect();
      }
    });

    updateSavedToken();
    this.onRoomStateUpdated();
  }

  private async attemptAutoReconnect(): Promise<void> {
    const saved = loadReconnectSession();
    if (!saved) {
      this.errorMessage = "Disconnected from room.";
      this.renderScreen();
      return;
    }

    this.reconnecting = true;
    this.renderHud();
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        const room = (await this.client.reconnect(
          saved.reconnectionToken,
        )) as Room<SyncedRoomState>;
        this.reconnecting = false;
        this.attachRoom(room);
        return;
      } catch {
        await new Promise((r) => setTimeout(r, 1500));
      }
    }

    this.reconnecting = false;
    clearReconnectSession();
    this.errorMessage = "Connection lost and reconnect window expired.";
    this.renderScreen();
  }

  private leaveRoom(): void {
    clearReconnectSession();
    const url = new URL(window.location.href);
    url.searchParams.delete("room");
    window.history.replaceState({}, "", url.toString());
    this.stopLoops();
    const oldRoom = this.room;
    this.room = null;
    if (oldRoom) {
      void oldRoom.leave(true);
    }
    this.hudRoot = null;
    this.hudStatusRoot = null;
    this.hudActionsRoot = null;
    this.hudBannersRoot = null;
    this.hudHintRoot = null;
    this.lastHudStatusHtml = "";
    this.lastHudActionsHtml = "";
    this.lastHudBannersHtml = "";
    this.lastHudHintText = "";
    this.lastPhase = "";
    this.showHelp = false;
    this.renderScreen();
  }

  private onRoomStateUpdated(): void {
    const state = this.room?.state;
    if (!state) return;

    if (state.phase !== this.lastPhase) {
      const prev = this.lastPhase;
      this.lastPhase = state.phase;
      if (state.phase === "victory" && prev === "playing") this.sfx.play("victory");
      if (state.phase === "defeat" && prev === "playing") this.sfx.play("defeat");
      if (state.phase === "playing") {
        this.mountGameStage();
      } else if (state.phase === "lobby") {
        this.stopLoops();
        this.renderScreen();
      } else {
        this.renderOverlays();
      }
      return;
    }

    if (state.phase === "lobby") {
      this.renderScreen();
    } else if (state.phase === "victory" || state.phase === "defeat") {
      this.renderOverlays();
    }
  }

  private collectPlayers(): LobbyPlayerView[] {
    const out: LobbyPlayerView[] = [];
    this.room?.state?.players?.forEach((p) => {
      out.push({
        id: p.id,
        name: p.name,
        role: (p.role as Role) || "floodlight",
        isBot: p.isBot,
        isHost: p.isHost,
        ready: p.ready,
        connected: p.connected,
      });
    });
    return out;
  }

  private renderScreen(): void {
    const state = this.room?.state;
    const data = {
      roomCode: state?.roomCode ?? null,
      localPlayerId: this.room?.sessionId ?? null,
      playerName: this.playerName,
      joinCodeInput: this.joinCodeInput,
      players: this.collectPlayers(),
      statusMessage: this.statusMessage,
      errorMessage: this.errorMessage,
      copiedLink: this.copiedLink,
      busy: this.busy,
    };

    this.root.innerHTML = this.room ? renderRoomLobbyHtml(data) : renderLandingHtml(data);
    this.bindLandingAndLobbyEvents();
  }

  private bindLandingAndLobbyEvents(): void {
    const nameInput = this.root.querySelector<HTMLInputElement>("#player-name-input");
    nameInput?.addEventListener("input", () => {
      this.playerName = nameInput.value;
    });

    const joinInput = this.root.querySelector<HTMLInputElement>("#join-code-input");
    joinInput?.addEventListener("input", () => {
      this.joinCodeInput = joinInput.value.toUpperCase();
    });

    this.root.querySelector("#btn-create-room")?.addEventListener("click", () => {
      void this.createRoom();
    });

    this.root.querySelector("#btn-join-room")?.addEventListener("click", () => {
      void this.joinByCode(this.joinCodeInput);
    });

    joinInput?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") void this.joinByCode(this.joinCodeInput);
    });

    this.root.querySelector("#btn-copy-invite")?.addEventListener("click", async () => {
      const code = this.room?.state?.roomCode;
      if (!code) return;
      await copyTextToClipboard(createShareableInviteLink(code));
      this.copiedLink = true;
      this.renderScreen();
      window.setTimeout(() => {
        this.copiedLink = false;
        if (this.room?.state?.phase === "lobby") this.renderScreen();
      }, 2000);
    });

    this.root.querySelector("#btn-leave-room")?.addEventListener("click", () => this.leaveRoom());
    this.root
      .querySelector("#btn-add-bot")
      ?.addEventListener("click", () => this.room?.send("add_bot"));
    this.root
      .querySelector("#btn-remove-bot")
      ?.addEventListener("click", () => this.room?.send("remove_bot"));
    this.root
      .querySelector("#btn-toggle-ready")
      ?.addEventListener("click", () => this.room?.send("toggle_ready"));
    this.root
      .querySelector("#btn-start-game")
      ?.addEventListener("click", () => this.room?.send("start_game"));

    this.root.querySelectorAll<HTMLButtonElement>(".role-option").forEach((btn) => {
      btn.addEventListener("click", () => {
        const role = btn.dataset.role;
        if (role) this.room?.send("select_role", { role });
      });
    });
  }

  private mountGameStage(): void {
    this.root.innerHTML = `
      <div class="game-stage">
        <canvas id="game-canvas"></canvas>
        <div class="hud-layer" id="hud-root">
          <div class="hud-top">
            <div class="hud-status-slot" id="hud-status-root"></div>
            <div class="hud-group actions-group" id="hud-actions-root"></div>
          </div>
          <div id="hud-banners-root"></div>
          <div class="hud-controls-corner">
            <span><kbd>WASD</kbd> Move</span>
            <span><kbd>Mouse</kbd> Aim</span>
            <span><kbd>E</kbd> Interact</span>
            <span><kbd>Q</kbd> Ping</span>
            <span><kbd>H</kbd> Help</span>
          </div>
          <div class="hud-bottom">
            <div class="hint-pill" id="hud-hint-root"></div>
          </div>
        </div>
        <div id="overlay-root"></div>
      </div>
    `;
    this.canvas = this.root.querySelector<HTMLCanvasElement>("#game-canvas");
    this.ctx = this.canvas?.getContext("2d") ?? null;
    this.hudRoot = this.root.querySelector<HTMLDivElement>("#hud-root");
    this.hudStatusRoot = this.root.querySelector<HTMLDivElement>("#hud-status-root");
    this.hudActionsRoot = this.root.querySelector<HTMLDivElement>("#hud-actions-root");
    this.hudBannersRoot = this.root.querySelector<HTMLDivElement>("#hud-banners-root");
    this.hudHintRoot = this.root.querySelector<HTMLDivElement>("#hud-hint-root");
    this.overlayRoot = this.root.querySelector<HTMLDivElement>("#overlay-root");
    this.lastHudStatusHtml = "";
    this.lastHudActionsHtml = "";
    this.lastHudBannersHtml = "";
    this.lastHudHintText = "";

    this.hudActionsRoot?.addEventListener("click", (e) => {
      const btn = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>("button");
      if (!btn) return;
      e.stopPropagation();

      if (btn.id === "btn-hud-copy") {
        const code = this.room?.state?.roomCode;
        if (!code) return;
        void copyTextToClipboard(createShareableInviteLink(code)).then(() => {
          this.copiedLink = true;
          this.renderHud();
          window.setTimeout(() => {
            this.copiedLink = false;
            this.renderHud();
          }, 2000);
        });
      } else if (btn.id === "btn-hud-ping") {
        this.input.triggerPing("need_light");
      } else if (btn.id === "btn-hud-mute") {
        this.sfx.toggleMute();
        this.renderHud();
      } else if (btn.id === "btn-hud-help") {
        this.showHelp = !this.showHelp;
        this.renderOverlays();
      } else if (btn.id === "btn-hud-leave") {
        this.leaveRoom();
      }
    });

    this.resizeCanvas();
    this.input.attach(window);
    this.renderHud();
    this.renderOverlays();

    this.stopLoops(false);
    this.lastFrameMs = performance.now();
    const frame = (nowMs: number) => {
      const dtSec = Math.min(0.1, (nowMs - this.lastFrameMs) / 1000);
      this.lastFrameMs = nowMs;
      this.renderGameFrame(nowMs / 1000, dtSec);
      if (nowMs - this.lastHudUpdateMs >= 150) {
        this.lastHudUpdateMs = nowMs;
        this.renderHud();
      }
      this.rafId = window.requestAnimationFrame(frame);
    };
    this.rafId = window.requestAnimationFrame(frame);

    this.inputTimer = window.setInterval(() => this.sendInputSample(), 50);
  }

  private stopLoops(detachInput = true): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.inputTimer !== null) {
      window.clearInterval(this.inputTimer);
      this.inputTimer = null;
    }
    if (detachInput) {
      this.input.detach(window);
    }
  }

  private resizeCanvas(): void {
    if (!this.canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
  }

  private sendInputSample(): void {
    const room = this.room;
    if (!room || room.state?.phase !== "playing") return;

    let localX = 800;
    let localY = 520;
    let localAim = 0;
    room.state.players.forEach((p) => {
      if (p.id === room.sessionId) {
        localX = p.x;
        localY = p.y;
        localAim = p.aimAngle;
      }
    });

    const mouse = this.input.getMouseScreenPosition();
    if (mouse.valid && this.canvas) {
      const rect = this.canvas.getBoundingClientRect();
      const world = screenToWorld(mouse.x, mouse.y, rect.left, rect.top, this.camera);
      this.input.updateMouseWorld(world.x, world.y);
    }

    const payload = this.input.sampleInput(localX, localY, localAim);
    if (payload.ping) {
      this.sfx.play("ping");
    }
    room.send("input", payload);
  }

  private renderGameFrame(timeSec: number, dtSec: number): void {
    const ctx = this.ctx;
    const canvas = this.canvas;
    const state = this.room?.state;
    if (!ctx || !canvas || !state) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const viewW = canvas.width / dpr;
    const viewH = canvas.height / dpr;

    const activeIds = new Set<string>();
    const players: RenderPlayerView[] = [];
    let focusX = 800;
    let focusY = 520;

    state.players.forEach((p) => {
      activeIds.add(p.id);
      const pose = this.interpolator.step(p.id, { x: p.x, y: p.y, aimAngle: p.aimAngle }, dtSec);
      const view: RenderPlayerView = {
        id: p.id,
        name: p.name,
        role: (p.role as Role) || "floodlight",
        isBot: p.isBot,
        connected: p.connected,
        x: pose.x,
        y: pose.y,
        aimAngle: pose.aimAngle,
        carryingFuse: p.carryingFuse,
        stunTimerSec: p.stunTimerSec,
        interactingSubstationId: p.interactingSubstationId,
      };
      players.push(view);
      if (p.id === this.room?.sessionId) {
        focusX = pose.x;
        focusY = pose.y;
      }
    });

    const shadows: RenderShadowView[] = [];
    for (const sh of state.shadows) {
      activeIds.add(sh.id);
      const pose = this.interpolator.step(sh.id, { x: sh.x, y: sh.y, aimAngle: 0 }, dtSec);
      shadows.push({
        id: sh.id,
        x: pose.x,
        y: pose.y,
        radius: sh.radius,
        frozen: sh.frozen,
      });
    }
    this.interpolator.prune(activeIds);

    const substations = [...state.substations].map((s) => ({
      id: s.id,
      name: s.name,
      kind: s.kind,
      x: s.x,
      y: s.y,
      radius: s.radius,
      status: s.status,
      progress: s.progress,
      breakers: [...s.breakers].map((b) => ({
        id: b.id,
        x: b.x,
        y: b.y,
        radius: b.radius,
        heldByPlayerId: b.heldByPlayerId,
      })),
    }));

    const pings = [...state.pings].map((pg) => ({
      id: pg.id,
      playerName: pg.playerName,
      kind: pg.kind,
      x: pg.x,
      y: pg.y,
      ttlSec: pg.ttlSec,
    }));

    this.camera = computeCameraState(
      focusX,
      focusY,
      viewW,
      viewH,
      DOWNTOWN_DISTRICT.width,
      DOWNTOWN_DISTRICT.height,
    );

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#050912";
    ctx.fillRect(0, 0, viewW, viewH);

    // World space rendering
    ctx.save();
    ctx.scale(this.camera.zoom, this.camera.zoom);
    ctx.translate(-this.camera.x, -this.camera.y);

    drawDistrictMap(ctx, DOWNTOWN_DISTRICT, timeSec);
    this.lighting.drawBeamOverlays(ctx, players);
    drawStandardSubstations(ctx, substations, timeSec);
    drawDualBreakerSubstations(ctx, substations, timeSec);
    drawShadows(ctx, shadows, timeSec);
    drawPlayers(ctx, players, this.room?.sessionId ?? null, timeSec);
    drawWorldPings(ctx, pings, timeSec);

    ctx.restore();

    // Darkness mask & storm atmosphere
    this.lighting.drawDarknessMask(
      ctx,
      viewW,
      viewH,
      this.camera,
      players,
      substations,
      DOWNTOWN_DISTRICT,
      state.storm.activeSec > 0,
    );

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawStormRain(ctx, viewW, viewH, timeSec, state.storm.activeSec > 0);

    const localRenderPlayer = players.find((p) => p.id === this.room?.sessionId) ?? null;
    const nearbyPrompt = computeNearbyInteractPrompt(
      localRenderPlayer,
      substations,
      DOWNTOWN_DISTRICT,
    );
    drawInteractPrompt(ctx, this.camera, nearbyPrompt, timeSec);

    const offscreenTargets: OffscreenTarget[] = [];
    for (const sub of substations) {
      if (sub.status === "restored") continue;
      offscreenTargets.push({
        x: sub.x,
        y: sub.y,
        color:
          sub.kind === "dual_breaker" ? "#c084fc" : sub.status === "blown" ? "#fb7185" : "#38bdf8",
        label:
          sub.kind === "dual_breaker"
            ? "2P BREAKER"
            : sub.status === "blown"
              ? "FUSE SUB"
              : "WIRE SUB",
      });
    }
    for (const pg of pings) {
      offscreenTargets.push({
        x: pg.x,
        y: pg.y,
        color: "#facc15",
        label: "PING",
      });
    }
    drawOffscreenIndicators(ctx, viewW, viewH, this.camera, offscreenTargets);
    drawTacticalMinimap(
      ctx,
      viewW,
      viewH,
      DOWNTOWN_DISTRICT,
      players,
      this.room?.sessionId ?? null,
      substations,
      pings,
      timeSec,
    );
    ctx.restore();
  }

  private renderHud(): void {
    if (!this.hudRoot || !this.room?.state) return;
    const st = this.room.state;

    let localRole: Role = "floodlight";
    let carryingFuse = false;
    let stunTimerSec = 0;
    st.players.forEach((p) => {
      if (p.id === this.room?.sessionId) {
        localRole = (p.role as Role) || "floodlight";
        carryingFuse = p.carryingFuse;
        stunTimerSec = p.stunTimerSec;
      }
    });

    const subs = [...st.substations].map((s) => ({
      id: s.id,
      name: s.name,
      kind: s.kind,
      status: s.status,
      breakers: [...s.breakers].map((b) => ({ id: b.id, heldByPlayerId: b.heldByPlayerId })),
    }));

    const hasUnfrozenShadow = [...st.shadows].some((sh) => !sh.frozen);
    const hint = computeObjectiveHint({
      role: localRole,
      carryingFuse,
      stunTimerSec,
      substations: subs,
      hasUnfrozenShadowNearTeam: hasUnfrozenShadow,
      stormSurgeActive: st.storm.activeSec > 0,
      stormWarningSec: st.storm.warningSec,
    });

    const nextStatusHtml = renderHudStatusHtml({
      batteryPct: st.batteryPct,
      elapsedSec: st.elapsedSec,
      substations: subs,
      localRole,
      carryingFuse,
    });
    if (this.hudStatusRoot && nextStatusHtml !== this.lastHudStatusHtml) {
      this.lastHudStatusHtml = nextStatusHtml;
      this.hudStatusRoot.innerHTML = nextStatusHtml;
    }

    const nextActionsHtml = renderHudActionsHtml({
      roomCode: st.roomCode,
      copiedRoom: this.copiedLink,
      muted: this.sfx.isMuted(),
    });
    if (this.hudActionsRoot && nextActionsHtml !== this.lastHudActionsHtml) {
      this.lastHudActionsHtml = nextActionsHtml;
      this.hudActionsRoot.innerHTML = nextActionsHtml;
    }

    const nextBannersHtml = renderHudBannersHtml({
      stormWarningSec: st.storm.warningSec,
      stormActiveSec: st.storm.activeSec,
      reconnecting: this.reconnecting,
    });
    if (this.hudBannersRoot && nextBannersHtml !== this.lastHudBannersHtml) {
      this.lastHudBannersHtml = nextBannersHtml;
      this.hudBannersRoot.innerHTML = nextBannersHtml;
    }

    if (this.hudHintRoot && hint !== this.lastHudHintText) {
      this.lastHudHintText = hint;
      this.hudHintRoot.textContent = hint;
    }
  }

  private renderOverlays(): void {
    if (!this.overlayRoot || !this.room?.state) return;
    const st = this.room.state;

    if (st.phase === "victory" || st.phase === "defeat") {
      let summary: MissionSummary | null = null;
      if (st.summaryJson) {
        try {
          summary = JSON.parse(st.summaryJson) as MissionSummary;
        } catch {
          summary = null;
        }
      }
      this.overlayRoot.innerHTML = renderEndgameHtml(summary, st.phase);
      this.overlayRoot
        .querySelector("#btn-play-again")
        ?.addEventListener("click", () => this.room?.send("play_again"));
      this.overlayRoot
        .querySelector("#btn-return-lobby")
        ?.addEventListener("click", () => this.room?.send("return_to_lobby"));
      this.overlayRoot
        .querySelector("#btn-endgame-leave")
        ?.addEventListener("click", () => this.leaveRoom());
      return;
    }

    this.overlayRoot.innerHTML = renderControlsOverlayHtml(this.showHelp);
    this.overlayRoot.querySelector("#btn-close-help")?.addEventListener("click", () => {
      this.showHelp = false;
      this.renderOverlays();
    });
    this.overlayRoot.querySelector("#controls-backdrop")?.addEventListener("click", (e) => {
      if ((e.target as HTMLElement).id === "controls-backdrop") {
        this.showHelp = false;
        this.renderOverlays();
      }
    });
  }

  private saveName(): void {
    const clean = this.playerName.trim().slice(0, 18) || "Crew";
    this.playerName = clean;
    if (typeof localStorage !== "undefined") {
      localStorage.setItem("blackout_name", clean);
    }
  }
}

const appRoot = document.querySelector<HTMLDivElement>("#app");
if (appRoot) {
  new BlackoutCrewApp(appRoot);
}
