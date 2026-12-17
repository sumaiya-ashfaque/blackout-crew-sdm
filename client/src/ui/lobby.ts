import { MAX_PLAYERS, MIN_PLAYERS, ROLE_SPECS, ROLES, type Role } from "@blackout-crew/shared";

export interface LobbyPlayerView {
  id: string;
  name: string;
  role: Role;
  isBot: boolean;
  isHost: boolean;
  ready: boolean;
  connected: boolean;
}

export interface LobbyRenderData {
  roomCode: string | null;
  localPlayerId: string | null;
  playerName: string;
  joinCodeInput: string;
  players: LobbyPlayerView[];
  statusMessage: string;
  errorMessage: string;
  copiedLink: boolean;
  busy: boolean;
}

function esc(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function computeRoleBalanceHint(players: readonly LobbyPlayerView[]): {
  balanced: boolean;
  message: string;
} {
  if (players.length < MIN_PLAYERS) {
    return {
      balanced: false,
      message: `Need at least ${MIN_PLAYERS} crew members to start — invite a friend or click "+ Add Bot".`,
    };
  }
  const hasLight = players.some((p) => p.role === "floodlight");
  const hasWire = players.some((p) => p.role === "electrician" || p.role === "relay");
  if (!hasLight) {
    return {
      balanced: false,
      message:
        "Tip: Assign at least one Floodlight Operator so someone can freeze shadow anomalies!",
    };
  }
  if (!hasWire) {
    return {
      balanced: false,
      message: "Tip: Assign an Electrician or Relay Tech for faster fuse runs and wiring!",
    };
  }
  return {
    balanced: true,
    message: "Balanced crew ready — Floodlight cover + repair specialists online!",
  };
}

export function renderLandingHtml(data: LobbyRenderData): string {
  return `
    <div class="landing-shell">
      <section class="landing-card">
        <div class="brand-header">
          <span class="brand-badge">2–4 PLAYER CO-OP</span>
          <h1>BLACKOUT CREW</h1>
          <p class="subtitle">
            Restore <strong>5 city substations</strong> before the backup battery hits 0%.
            Aim Floodlights to freeze storm shadows, haul fuses, and sync 2-player Dual Breakers!
          </p>
        </div>

        ${data.errorMessage ? `<div class="alert alert-error">${esc(data.errorMessage)}</div>` : ""}
        ${data.statusMessage ? `<div class="alert alert-info">${esc(data.statusMessage)}</div>` : ""}

        <div class="how-to-join-steps">
          <div class="join-step">
            <span class="step-num">1</span>
            <div>
              <strong>Create a Room</strong>
              <span>Host clicks <em>Create New Room</em> to open a lobby</span>
            </div>
          </div>
          <div class="join-step">
            <span class="step-num">2</span>
            <div>
              <strong>Invite Player 2 (or Add Bots)</strong>
              <span>Send the 1-click Invite Link / 6-char Code, or click <em>+ Add Bot</em></span>
            </div>
          </div>
          <div class="join-step">
            <span class="step-num">3</span>
            <div>
              <strong>Restore 5 Substations</strong>
              <span>Freeze shadows with Floodlight, install fuses &amp; sync 2P Breakers</span>
            </div>
          </div>
        </div>

        <div class="form-row">
          <label for="player-name-input">Your Callsign</label>
          <input
            id="player-name-input"
            type="text"
            maxlength="18"
            placeholder="e.g. Lineman-1"
            value="${esc(data.playerName)}"
            ${data.busy ? "disabled" : ""}
          />
        </div>

        <div class="action-grid">
          <button id="btn-create-room" class="btn btn-primary" ${data.busy ? "disabled" : ""}>
            ⚡ Create New Room
          </button>

          <div class="join-box">
            <input
              id="join-code-input"
              type="text"
              maxlength="6"
              placeholder="ROOM CODE"
              value="${esc(data.joinCodeInput)}"
              ${data.busy ? "disabled" : ""}
            />
            <button id="btn-join-room" class="btn btn-secondary" ${data.busy ? "disabled" : ""}>
              Join Room
            </button>
          </div>
        </div>

        <div class="quick-roles">
          ${ROLES.map((r) => {
            const spec = ROLE_SPECS[r];
            return `
              <div class="mini-role role-${r}">
                <strong>${esc(spec.label)}</strong>
                <span>${esc(spec.tagline)}</span>
              </div>
            `;
          }).join("")}
        </div>

        <div class="controls-strip">
          <span><kbd>WASD</kbd> / <kbd>Arrows</kbd> Move</span>
          <span><kbd>Mouse</kbd> Aim Beam</span>
          <span><kbd>E</kbd> / <kbd>Space</kbd> Fuse / Wire / Breaker</span>
          <span><kbd>Q</kbd> / <kbd>Right-Click</kbd> Team Ping</span>
        </div>
      </section>
    </div>
  `;
}

export function renderRoomLobbyHtml(data: LobbyRenderData): string {
  const local = data.players.find((p) => p.id === data.localPlayerId) ?? null;
  const isHost = Boolean(local?.isHost);
  const canAddBot = data.players.length < MAX_PLAYERS;
  const hasBots = data.players.some((p) => p.isBot);
  const canStart = isHost && data.players.length >= MIN_PLAYERS;
  const balance = computeRoleBalanceHint(data.players);

  return `
    <div class="landing-shell">
      <section class="lobby-card">
        <header class="lobby-header">
          <div>
            <span class="brand-badge">DISPATCH LOBBY</span>
            <h2>Room <span class="code-pill">${esc(data.roomCode ?? "------")}</span></h2>
          </div>
          <div class="header-actions">
            <button id="btn-copy-invite" class="btn btn-secondary">
              ${data.copiedLink ? "✓ Invite Link Copied!" : "🔗 Copy Invite Link"}
            </button>
            <button id="btn-leave-room" class="btn btn-ghost">Leave</button>
          </div>
        </header>

        ${data.errorMessage ? `<div class="alert alert-error">${esc(data.errorMessage)}</div>` : ""}

        ${
          data.players.length < MIN_PLAYERS
            ? `<div class="onboarding-callout">
                <strong>Ready for Player 2?</strong> Click <strong>🔗 Copy Invite Link</strong> above and send it to a friend (or open it in a 2nd browser tab) — or click <strong>+ Add Bot</strong> below to play solo with AI crewmates!
              </div>`
            : ""
        }

        <div class="lobby-columns">
          <div class="lobby-col">
            <div class="col-header">
              <h3>Crew Roster (${data.players.length}/${MAX_PLAYERS})</h3>
              <div class="bot-controls">
                <button id="btn-add-bot" class="btn btn-small btn-accent" ${canAddBot ? "" : "disabled"}>
                  + Add Bot
                </button>
                <button id="btn-remove-bot" class="btn btn-small btn-ghost" ${hasBots ? "" : "disabled"}>
                  − Remove Bot
                </button>
              </div>
            </div>

            <ul class="roster-list">
              ${data.players
                .map((p) => {
                  const isMe = p.id === data.localPlayerId;
                  return `
                    <li class="roster-item ${isMe ? "is-me" : ""}">
                      <div class="roster-left">
                        <span class="role-dot role-${p.role}"></span>
                        <strong>${esc(p.name)}</strong>
                        ${p.isHost ? '<span class="tag tag-host">HOST</span>' : ""}
                        ${p.isBot ? '<span class="tag tag-bot">BOT</span>' : ""}
                        ${isMe ? '<span class="tag tag-you">YOU</span>' : ""}
                      </div>
                      <div class="roster-right">
                        <span class="role-pill role-${p.role}">${esc(ROLE_SPECS[p.role].label)}</span>
                        <span class="ready-pill ${p.ready ? "ready" : ""}">${p.ready ? "READY" : "WAITING"}</span>
                      </div>
                    </li>
                  `;
                })
                .join("")}
            </ul>

            <div class="balance-banner ${balance.balanced ? "ok" : "warn"}">
              ${esc(balance.message)}
            </div>
          </div>

          <div class="lobby-col">
            <h3>Select Your Role</h3>
            <div class="role-picker">
              ${ROLES.map((r) => {
                const spec = ROLE_SPECS[r];
                const selected = local?.role === r;
                return `
                  <button class="role-option role-${r} ${selected ? "selected" : ""}" data-role="${r}">
                    <div class="role-opt-title">
                      <strong>${esc(spec.label)}</strong>
                      ${selected ? '<span class="selected-badge">ACTIVE</span>' : ""}
                    </div>
                    <p>${esc(spec.tagline)}</p>
                  </button>
                `;
              }).join("")}
            </div>
          </div>
        </div>

        <footer class="lobby-footer">
          <div class="controls-strip compact">
            <span><kbd>WASD</kbd>/<kbd>Arrows</kbd> Move</span>
            <span><kbd>Mouse</kbd> Aim</span>
            <span><kbd>E</kbd>/<kbd>Space</kbd> Interact</span>
            <span><kbd>Q</kbd> Ping</span>
          </div>
          <div class="footer-buttons">
            ${
              !isHost
                ? `<button id="btn-toggle-ready" class="btn btn-secondary">${local?.ready ? "Unready" : "Ready Up"}</button>`
                : ""
            }
            <button id="btn-start-game" class="btn btn-primary" ${canStart ? "" : "disabled"}>
              ${isHost ? "⚡ Start Mission" : "Waiting for Host to Start..."}
            </button>
          </div>
        </footer>
      </section>
    </div>
  `;
}
