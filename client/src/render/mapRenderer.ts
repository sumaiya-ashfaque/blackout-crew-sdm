import type { DistrictMap } from "@blackout-crew/shared";

export function drawDistrictMap(
  ctx: CanvasRenderingContext2D,
  map: DistrictMap,
  timeSec: number,
): void {
  // Asphalt street bed
  ctx.fillStyle = "#0b1322";
  ctx.fillRect(0, 0, map.width, map.height);

  // Subtle street grid lines
  ctx.strokeStyle = "rgba(148, 163, 184, 0.06)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= map.width; x += 80) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, map.height);
  }
  for (let y = 0; y <= map.height; y += 80) {
    ctx.moveTo(0, y);
    ctx.lineTo(map.width, y);
  }
  ctx.stroke();

  // Outer perimeter hazard border
  ctx.strokeStyle = "rgba(245, 158, 11, 0.35)";
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, map.width - 40, map.height - 40);

  // Spawn plaza emblem at center crossroads
  ctx.save();
  ctx.strokeStyle = "rgba(56, 189, 248, 0.18)";
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.arc(800, 550, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "rgba(148, 163, 184, 0.28)";
  ctx.font = "600 11px Inter, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("CENTRAL PLAZA", 800, 554);
  ctx.restore();

  // Solid city blocks with stylized rooftops
  for (const obs of map.obstacles) {
    // Sidewalk apron
    ctx.fillStyle = "#121d31";
    ctx.fillRect(obs.x - 5, obs.y - 5, obs.w + 10, obs.h + 10);

    // Building footprint
    ctx.fillStyle = "#18243c";
    ctx.fillRect(obs.x, obs.y, obs.w, obs.h);

    // Inner roof parapet
    ctx.strokeStyle = "rgba(148, 163, 184, 0.24)";
    ctx.lineWidth = 2;
    ctx.strokeRect(obs.x + 1, obs.y + 1, obs.w - 2, obs.h - 2);
    ctx.strokeStyle = "rgba(15, 23, 42, 0.7)";
    ctx.strokeRect(obs.x + 10, obs.y + 10, obs.w - 20, obs.h - 20);

    // Roof HVAC details
    ctx.fillStyle = "#101a2d";
    ctx.fillRect(obs.x + 18, obs.y + 18, 28, 20);
    ctx.fillRect(obs.x + obs.w - 46, obs.y + obs.h - 36, 26, 18);

    if (obs.label) {
      ctx.fillStyle = "rgba(148, 163, 184, 0.45)";
      ctx.font = "600 12px Inter, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(obs.label.toUpperCase(), obs.x + obs.w / 2, obs.y + obs.h / 2 + 4);
    }
  }

  // Glowing Fuse Depots
  const pulse = 0.65 + 0.35 * Math.sin(timeSec * 3.2);
  for (const depot of map.fuseDepots) {
    ctx.save();
    ctx.fillStyle = `rgba(245, 158, 11, ${0.12 + pulse * 0.08})`;
    ctx.beginPath();
    ctx.arc(depot.x, depot.y, depot.radius + 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `rgba(245, 158, 11, ${0.55 + pulse * 0.35})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(depot.x, depot.y, depot.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Crate icon
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(depot.x - 16, depot.y - 12, 32, 24);
    ctx.fillStyle = "#0b1322";
    ctx.font = "700 13px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("⚡", depot.x, depot.y + 5);

    ctx.fillStyle = "#fde68a";
    ctx.font = "700 11px Inter, system-ui, sans-serif";
    ctx.fillText("FUSE DEPOT", depot.x, depot.y - depot.radius - 8);
    ctx.restore();
  }
}

export function drawStormRain(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeSec: number,
  surgeActive: boolean,
): void {
  ctx.save();
  const count = surgeActive ? 95 : 50;
  ctx.strokeStyle = surgeActive ? "rgba(125, 211, 252, 0.28)" : "rgba(148, 163, 184, 0.16)";
  ctx.lineWidth = surgeActive ? 1.5 : 1;
  ctx.beginPath();
  for (let i = 0; i < count; i++) {
    const seed = i * 97.31;
    const x = ((seed * 13 + timeSec * (surgeActive ? 360 : 210)) % (width + 120)) - 60;
    const y = ((seed * 29 + timeSec * (surgeActive ? 880 : 560)) % (height + 120)) - 60;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 10, y + (surgeActive ? 26 : 18));
  }
  ctx.stroke();
  ctx.restore();
}
