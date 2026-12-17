import { ROLE_SPECS, type Role } from "@blackout-crew/shared";

export interface HudSubstationPip {
  id: string;
  name: string;
  kind: string;
  status: string;
}

export interface HudRenderData {
  roomCode: string;
  batteryPct: number;
  elapsedSec: number;
  substations: HudSubstationPip[];
  stormWarningSec: number;
  stormActiveSec: number;
  hint: string;
  muted: boolean;
  reconnecting: boolean;
  copiedRoom: boolean;
  localRole?: Role;
  carryingFuse?: boolean;
}

export function formatMissionTime(elapsedSec: number): string {
  const total = Math.max(0, Math.floor(elapsedSec));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function renderHudStatusHtml(
  data: Pick<
    HudRenderData,
    "batteryPct" | "elapsedSec" | "substations" | "localRole" | "carryingFuse"
  >,
): string {
  const pct = Math.max(0, Math.min(100, Math.round(data.batteryPct)));
  const restored = data.substations.filter((s) => s.status === "restored").length;
  const batteryClass = pct <= 25 ? "critical" : pct <= 50 ? "warn" : "healthy";

  const roleBadge = data.localRole
    ? `<span class="hud-role-pill role-${data.localRole}">YOU: ${ROLE_SPECS[data.localRole].label.toUpperCase()}</span>`
    : "";
  const fuseBadge = data.carryingFuse ? `<span class="hud-fuse-pill">⚡ CARRYING FUSE</span>` : "";

  return `
      <div class="hud-group battery-group">
        <span class="hud-label">CITY BATTERY</span>
        <div class="battery-bar">
          <div class="battery-fill ${batteryClass}" style="width:${pct}%"></div>
        </div>
        <strong class="battery-val ${batteryClass}">${pct}%</strong>
        ${roleBadge}
        ${fuseBadge}
      </div>

      <div class="hud-group subs-group">
        <span class="hud-label">SUBSTATIONS ${restored}/${data.substations.length}</span>
        <div class="sub-pips">
          ${data.substations
            .map(
              (s) =>
                `<span class="sub-pip status-${s.status} kind-${s.kind}" title="${s.name} (${s.status})"></span>`,
            )
            .join("")}
        </div>
      </div>

      <div class="hud-group timer-group">
        <span class="hud-label">TIME</span>
        <strong>${formatMissionTime(data.elapsedSec)}</strong>
      </div>
  `;
}

export function renderHudActionsHtml(
  data: Pick<HudRenderData, "roomCode" | "copiedRoom" | "muted">,
): string {
  return `
        <button type="button" id="btn-hud-copy" class="hud-btn" title="Copy room invite link">
          ${data.copiedRoom ? "✓ Copied" : `Room ${data.roomCode}`}
        </button>
        <button type="button" id="btn-hud-ping" class="hud-btn" title="Send contextual team ping (Q)">
          Ping [Q]
        </button>
        <button type="button" id="btn-hud-mute" class="hud-btn" title="Toggle sound effects">
          ${data.muted ? "🔇 Muted" : "🔊 SFX"}
        </button>
        <button type="button" id="btn-hud-help" class="hud-btn" title="Toggle Controls & Roles guide (H)">
          ? Help
        </button>
        <button type="button" id="btn-hud-leave" class="hud-btn hud-btn-danger" title="Leave match and return to main menu">
          ✕ Leave
        </button>
  `;
}

export function renderHudBannersHtml(
  data: Pick<HudRenderData, "stormActiveSec" | "stormWarningSec" | "reconnecting">,
): string {
  const stormBanner =
    data.stormActiveSec > 0
      ? `<div class="storm-banner active">⚡ STORM SURGE ACTIVE (${Math.ceil(data.stormActiveSec)}s) — HIGH BATTERY DRAIN!</div>`
      : data.stormWarningSec > 0
        ? `<div class="storm-banner warning">⚠ STORM SURGE IN ${Math.ceil(data.stormWarningSec)}s — COVER TEAMMATES!</div>`
        : "";

  const reconnectBanner = data.reconnecting
    ? `<div class="reconnect-banner">Connection interrupted — reconnecting to your crew...</div>`
    : "";

  return `${stormBanner}${reconnectBanner}`;
}

export function renderHudHtml(data: HudRenderData): string {
  return `
    <div class="hud-top">
      <div class="hud-status-slot">
        ${renderHudStatusHtml(data)}
      </div>
      <div class="hud-group actions-group">
        ${renderHudActionsHtml(data)}
      </div>
    </div>

    ${renderHudBannersHtml(data)}

    <div class="hud-controls-corner">
      <span><kbd>WASD</kbd> Move</span>
      <span><kbd>Mouse</kbd> Aim</span>
      <span><kbd>E</kbd> Interact</span>
      <span><kbd>Q</kbd> Ping</span>
      <span><kbd>H</kbd> Help</span>
    </div>

    <div class="hud-bottom">
      <div class="hint-pill">${data.hint}</div>
    </div>
  `;
}
