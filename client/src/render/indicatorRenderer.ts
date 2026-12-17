import type { CameraState } from "./camera.js";

export interface RenderPingView {
  id: string;
  playerName: string;
  kind: string;
  x: number;
  y: number;
  ttlSec: number;
}

export interface OffscreenTarget {
  x: number;
  y: number;
  color: string;
  label: string;
}

const PING_STYLE: Record<string, { color: string; label: string }> = {
  need_light: { color: "#facc15", label: "NEED LIGHT" },
  hold_breaker: { color: "#c084fc", label: "HOLD BREAKER" },
  fuse_here: { color: "#38bdf8", label: "FUSE HERE" },
  danger: { color: "#fb7185", label: "DANGER!" },
};

export function drawWorldPings(
  ctx: CanvasRenderingContext2D,
  pings: readonly RenderPingView[],
  timeSec: number,
): void {
  for (const ping of pings) {
    const style = PING_STYLE[ping.kind] ?? PING_STYLE.need_light!;
    const ripple = ((timeSec * 1.4) % 1) * 44;
    const alpha = Math.min(1, ping.ttlSec / 1.5);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = style.color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(ping.x, ping.y, 12 + ripple, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = style.color;
    ctx.beginPath();
    ctx.arc(ping.x, ping.y, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = "700 11px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`${style.label} (${ping.playerName})`, ping.x, ping.y - 18);
    ctx.restore();
  }
}

export function drawOffscreenIndicators(
  ctx: CanvasRenderingContext2D,
  viewportW: number,
  viewportH: number,
  camera: CameraState,
  targets: readonly OffscreenTarget[],
): void {
  const margin = 34;
  ctx.save();
  for (const t of targets) {
    const sx = (t.x - camera.x) * camera.zoom;
    const sy = (t.y - camera.y) * camera.zoom;
    if (sx >= margin && sx <= viewportW - margin && sy >= margin && sy <= viewportH - margin) {
      continue;
    }

    const cx = viewportW / 2;
    const cy = viewportH / 2;
    const angle = Math.atan2(sy - cy, sx - cx);
    const ex = Math.max(margin, Math.min(viewportW - margin, sx));
    const ey = Math.max(margin + 46, Math.min(viewportH - margin - 42, sy));

    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(angle);
    ctx.fillStyle = t.color;
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(-7, -6);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-7, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = t.color;
    ctx.font = "700 9px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(t.label, ex, ey + 17);
  }
  ctx.restore();
}
