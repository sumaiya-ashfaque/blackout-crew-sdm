import type { DistrictMap, Role } from "@blackout-crew/shared";

export interface MinimapRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface MinimapPlayerView {
  id: string;
  x: number;
  y: number;
  aimAngle: number;
  role: Role;
  connected: boolean;
}

export interface MinimapSubstationView {
  id: string;
  kind: string;
  x: number;
  y: number;
  status: string;
}

export interface MinimapPingView {
  x: number;
  y: number;
}

const ROLE_MINIMAP_COLOR: Record<Role, string> = {
  floodlight: "#facc15",
  electrician: "#38bdf8",
  relay: "#c084fc",
};

export function computeMinimapRect(viewportWidth: number, viewportHeight: number): MinimapRect {
  const w = 216;
  const h = 148;
  const margin = 14;
  return {
    x: Math.max(margin, viewportWidth - w - margin),
    y: Math.max(66, viewportHeight - h - margin - 18),
    w,
    h,
  };
}

export function projectWorldToMinimap(
  worldX: number,
  worldY: number,
  map: Pick<DistrictMap, "width" | "height">,
  rect: MinimapRect,
): { x: number; y: number } {
  const padX = 8;
  const padTop = 22;
  const padBottom = 20;
  const innerW = Math.max(1, rect.w - padX * 2);
  const innerH = Math.max(1, rect.h - padTop - padBottom);
  const clampedX = Math.max(0, Math.min(map.width, worldX));
  const clampedY = Math.max(0, Math.min(map.height, worldY));
  return {
    x: rect.x + padX + (clampedX / map.width) * innerW,
    y: rect.y + padTop + (clampedY / map.height) * innerH,
  };
}

export function drawTacticalMinimap(
  ctx: CanvasRenderingContext2D,
  viewportWidth: number,
  viewportHeight: number,
  map: DistrictMap,
  players: readonly MinimapPlayerView[],
  localPlayerId: string | null,
  substations: readonly MinimapSubstationView[],
  pings: readonly MinimapPingView[],
  timeSec: number,
): void {
  if (viewportWidth < 520 || viewportHeight < 360) return;

  const rect = computeMinimapRect(viewportWidth, viewportHeight);
  const pulse = 0.55 + 0.45 * Math.sin(timeSec * 5.5);

  ctx.save();

  // Panel background
  ctx.fillStyle = "rgba(7, 12, 24, 0.86)";
  ctx.strokeStyle = "rgba(148, 163, 184, 0.34)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fill();
  ctx.stroke();

  // Header
  ctx.fillStyle = "#cbd5e1";
  ctx.font = "700 10px Inter, system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("DISTRICT RADAR", rect.x + 10, rect.y + 14);

  const restored = substations.filter((s) => s.status === "restored").length;
  ctx.fillStyle = restored === substations.length ? "#34d399" : "#38bdf8";
  ctx.textAlign = "right";
  ctx.fillText(`${restored}/${substations.length} ONLINE`, rect.x + rect.w - 10, rect.y + 14);

  // Inner district frame
  const topLeft = projectWorldToMinimap(0, 0, map, rect);
  const bottomRight = projectWorldToMinimap(map.width, map.height, map, rect);
  const innerW = bottomRight.x - topLeft.x;
  const innerH = bottomRight.y - topLeft.y;
  ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
  ctx.fillRect(topLeft.x, topLeft.y, innerW, innerH);
  ctx.strokeStyle = "rgba(148, 163, 184, 0.2)";
  ctx.lineWidth = 1;
  ctx.strokeRect(topLeft.x, topLeft.y, innerW, innerH);

  // Buildings
  ctx.fillStyle = "rgba(51, 65, 85, 0.72)";
  for (const obs of map.obstacles) {
    const p1 = projectWorldToMinimap(obs.x, obs.y, map, rect);
    const p2 = projectWorldToMinimap(obs.x + obs.w, obs.y + obs.h, map, rect);
    ctx.fillRect(p1.x, p1.y, Math.max(2, p2.x - p1.x), Math.max(2, p2.y - p1.y));
  }

  // Fuse Depots (amber diamonds)
  for (const depot of map.fuseDepots) {
    const pt = projectWorldToMinimap(depot.x, depot.y, map, rect);
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y - 4.5);
    ctx.lineTo(pt.x + 4.5, pt.y);
    ctx.lineTo(pt.x, pt.y + 4.5);
    ctx.lineTo(pt.x - 4.5, pt.y);
    ctx.closePath();
    ctx.fill();
  }

  // Substations
  for (const sub of substations) {
    const pt = projectWorldToMinimap(sub.x, sub.y, map, rect);
    const isRestored = sub.status === "restored";
    const isDual = sub.kind === "dual_breaker";
    const color = isRestored
      ? "#10b981"
      : isDual
        ? "#c084fc"
        : sub.status === "blown"
          ? "#fb7185"
          : "#38bdf8";

    if (!isRestored) {
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.35 + pulse * 0.4;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 6 + pulse * 2.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = color;
    if (isDual) {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(pt.x - 4, pt.y - 4, 8, 8);
    }
  }

  // Team pings
  for (const ping of pings) {
    const pt = projectWorldToMinimap(ping.x, ping.y, map, rect);
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 4 + pulse * 5, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Players (teammates first, local player on top)
  for (const p of players) {
    if (!p.connected || p.id === localPlayerId) continue;
    const pt = projectWorldToMinimap(p.x, p.y, map, rect);
    ctx.fillStyle = ROLE_MINIMAP_COLOR[p.role];
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  const local = players.find((p) => p.id === localPlayerId && p.connected);
  if (local) {
    const pt = projectWorldToMinimap(local.x, local.y, map, rect);
    // Facing tick
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    ctx.lineTo(pt.x + Math.cos(local.aimAngle) * 8, pt.y + Math.sin(local.aimAngle) * 8);
    ctx.stroke();

    // Bright YOU marker
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ROLE_MINIMAP_COLOR[local.role];
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }

  // Compact footer legend
  ctx.font = "600 9px Inter, system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillStyle = "#fbbf24";
  ctx.fillText("◆ Fuse", rect.x + 10, rect.y + rect.h - 6);
  ctx.fillStyle = "#fb7185";
  ctx.fillText("■ Sub", rect.x + 56, rect.y + rect.h - 6);
  ctx.fillStyle = "#c084fc";
  ctx.fillText("● 2P Breaker", rect.x + 96, rect.y + rect.h - 6);
  ctx.fillStyle = "#ffffff";
  ctx.fillText("● You", rect.x + 168, rect.y + rect.h - 6);

  ctx.restore();
}
