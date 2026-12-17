import { PLAYER_RADIUS, type DistrictMap } from "@blackout-crew/shared";
import type { CameraState } from "./camera.js";

export interface PromptPlayerView {
  id: string;
  x: number;
  y: number;
  carryingFuse: boolean;
  stunTimerSec: number;
}

export interface PromptBreakerView {
  id: string;
  x: number;
  y: number;
  radius: number;
  heldByPlayerId: string;
}

export interface PromptSubstationView {
  id: string;
  kind: string;
  x: number;
  y: number;
  radius: number;
  status: string;
  progress: number;
  breakers: readonly PromptBreakerView[];
}

export interface InteractPrompt {
  x: number;
  y: number;
  text: string;
  tone: "action" | "warn" | "sync";
}

export function computeNearbyInteractPrompt(
  player: PromptPlayerView | null,
  substations: readonly PromptSubstationView[],
  map: DistrictMap,
): InteractPrompt | null {
  if (!player || player.stunTimerSec > 0) return null;

  // 1. Dual-breaker pads
  for (const sub of substations) {
    if (sub.kind !== "dual_breaker" || sub.status === "restored") continue;
    for (const pad of sub.breakers) {
      const d = Math.hypot(player.x - pad.x, player.y - pad.y);
      if (d <= pad.radius + PLAYER_RADIUS + 18) {
        const otherPad = sub.breakers.find((b) => b.id !== pad.id);
        const selfHolding = pad.heldByPlayerId === player.id;
        const partnerHolding = Boolean(
          otherPad?.heldByPlayerId && otherPad.heldByPlayerId !== player.id,
        );

        if (selfHolding && partnerHolding) {
          return {
            x: pad.x,
            y: pad.y - pad.radius - 20,
            text: `SYNCING ${Math.round(sub.progress)}% — KEEP HOLDING [E]`,
            tone: "sync",
          };
        }
        if (selfHolding) {
          return {
            x: pad.x,
            y: pad.y - pad.radius - 20,
            text: `HOLDING SWITCH ${pad.id} — PING [Q] FOR PARTNER`,
            tone: "sync",
          };
        }
        if (partnerHolding) {
          return {
            x: pad.x,
            y: pad.y - pad.radius - 20,
            text: `HOLD [E] ON SWITCH ${pad.id} TO SYNC NOW!`,
            tone: "sync",
          };
        }
        return {
          x: pad.x,
          y: pad.y - pad.radius - 20,
          text: `HOLD [E] ON SWITCH ${pad.id} (NEEDS 2 PLAYERS)`,
          tone: "action",
        };
      }
    }
  }

  // 2. Standard substations
  for (const sub of substations) {
    if (sub.kind !== "standard" || sub.status === "restored") continue;
    const d = Math.hypot(player.x - sub.x, player.y - sub.y);
    if (d <= sub.radius + PLAYER_RADIUS + 18) {
      if (sub.status === "blown") {
        if (player.carryingFuse) {
          return {
            x: sub.x,
            y: sub.y - sub.radius - 24,
            text: "PRESS [E] TO INSTALL FUSE",
            tone: "action",
          };
        }
        return {
          x: sub.x,
          y: sub.y - sub.radius - 24,
          text: "NEEDS YELLOW FUSE FROM FUSE DEPOT",
          tone: "warn",
        };
      }
      return {
        x: sub.x,
        y: sub.y - sub.radius - 24,
        text:
          sub.progress > 0 ? `HOLD [E] WIRING ${Math.round(sub.progress)}%` : "HOLD [E] TO WIRE",
        tone: "action",
      };
    }
  }

  // 3. Fuse depots
  if (!player.carryingFuse) {
    for (const depot of map.fuseDepots) {
      const d = Math.hypot(player.x - depot.x, player.y - depot.y);
      if (d <= depot.radius + PLAYER_RADIUS + 18) {
        return {
          x: depot.x,
          y: depot.y - depot.radius - 22,
          text: "PRESS [E] TO PICK UP FUSE",
          tone: "action",
        };
      }
    }
  }

  return null;
}

export function drawInteractPrompt(
  ctx: CanvasRenderingContext2D,
  camera: CameraState,
  prompt: InteractPrompt | null,
  timeSec: number,
): void {
  if (!prompt) return;

  const bob = Math.sin(timeSec * 6) * 2.5;
  const sx = (prompt.x - camera.x) * camera.zoom;
  const sy = (prompt.y - camera.y) * camera.zoom + bob;

  ctx.save();
  ctx.font = "800 12px Inter, system-ui, sans-serif";
  const textWidth = ctx.measureText(prompt.text).width;
  const padX = 12;
  const boxW = textWidth + padX * 2;
  const boxH = 26;
  const left = sx - boxW / 2;
  const top = sy - boxH;

  const bg =
    prompt.tone === "warn"
      ? "rgba(244, 63, 94, 0.94)"
      : prompt.tone === "sync"
        ? "rgba(245, 158, 11, 0.96)"
        : "rgba(14, 165, 233, 0.95)";
  const fg = prompt.tone === "sync" ? "#0b1120" : "#ffffff";

  ctx.fillStyle = bg;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(left, top, boxW, boxH, 999);
  ctx.fill();
  ctx.stroke();

  // Pointer caret
  ctx.beginPath();
  ctx.moveTo(sx - 5, top + boxH);
  ctx.lineTo(sx + 5, top + boxH);
  ctx.lineTo(sx, top + boxH + 6);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = fg;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(prompt.text, sx, top + boxH / 2 + 0.5);
  ctx.restore();
}
