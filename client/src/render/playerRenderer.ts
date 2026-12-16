import type { Role } from "@blackout-crew/shared";

export interface RenderPlayerView {
  id: string;
  name: string;
  role: Role;
  isBot: boolean;
  connected: boolean;
  x: number;
  y: number;
  aimAngle: number;
  carryingFuse: boolean;
  stunTimerSec: number;
  interactingSubstationId: string;
}

const ROLE_COLORS: Record<Role, { fill: string; ring: string; badge: string }> = {
  floodlight: { fill: "#f59e0b", ring: "#fef08a", badge: "LIGHT" },
  electrician: { fill: "#38bdf8", ring: "#bae6fd", badge: "WIRE" },
  relay: { fill: "#a855f7", ring: "#e9d5ff", badge: "RELAY" },
};

export function drawPlayers(
  ctx: CanvasRenderingContext2D,
  players: readonly RenderPlayerView[],
  localPlayerId: string | null,
  timeSec: number,
): void {
  for (const p of players) {
    const palette = ROLE_COLORS[p.role] ?? ROLE_COLORS.floodlight;
    ctx.save();
    ctx.globalAlpha = p.connected ? 1 : 0.45;

    // Relay Tech aura ring
    if (p.role === "relay" && p.connected && p.stunTimerSec <= 0) {
      ctx.strokeStyle = "rgba(168, 85, 247, 0.22)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 140, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Local player subtle selection ring
    if (p.id === localPlayerId) {
      ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 24, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Body circle
    ctx.fillStyle = p.stunTimerSec > 0 ? "#ef4444" : palette.fill;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 18, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = palette.ring;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Directional headlamp/nozzle indicator
    const dirX = p.x + Math.cos(p.aimAngle) * 18;
    const dirY = p.y + Math.sin(p.aimAngle) * 18;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(dirX, dirY, 5, 0, Math.PI * 2);
    ctx.fill();

    // Carried fuse floating icon
    if (p.carryingFuse) {
      const fx = p.x + 17;
      const fy = p.y - 16 + Math.sin(timeSec * 6) * 2;
      ctx.fillStyle = "#facc15";
      ctx.fillRect(fx - 7, fy - 7, 14, 14);
      ctx.fillStyle = "#0b1322";
      ctx.font = "700 10px Inter, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("⚡", fx, fy + 4);
    }

    // Wiring active pulse ring
    if (p.interactingSubstationId) {
      const pulseR = 22 + Math.sin(timeSec * 9) * 3;
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, pulseR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Callsign + role/bot tag
    const tag = !p.connected ? `${p.name} [RECONNECTING]` : p.isBot ? `${p.name} [BOT]` : p.name;
    ctx.font = "600 11px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#f8fafc";
    ctx.fillText(tag, p.x, p.y - 26);

    ctx.font = "700 9px Inter, system-ui, sans-serif";
    ctx.fillStyle = palette.ring;
    ctx.fillText(p.stunTimerSec > 0 ? "STUNNED!" : palette.badge, p.x, p.y + 32);

    ctx.restore();
  }
}
