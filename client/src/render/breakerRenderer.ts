export interface RenderBreakerPadView {
  id: string;
  x: number;
  y: number;
  radius: number;
  heldByPlayerId: string;
}

export interface RenderDualSubstationView {
  id: string;
  name: string;
  kind: string;
  x: number;
  y: number;
  radius: number;
  status: string;
  progress: number;
  breakers: readonly RenderBreakerPadView[];
}

export function drawDualBreakerSubstations(
  ctx: CanvasRenderingContext2D,
  substations: readonly RenderDualSubstationView[],
  timeSec: number,
): void {
  for (const sub of substations) {
    if (sub.kind !== "dual_breaker" || sub.breakers.length < 2) continue;
    const [padA, padB] = [sub.breakers[0]!, sub.breakers[1]!];
    const isRestored = sub.status === "restored";
    const heldA = padA.heldByPlayerId !== "";
    const heldB = padB.heldByPlayerId !== "";
    const bothHeld = heldA && heldB;
    const oneHeld = (heldA || heldB) && !bothHeld;

    ctx.save();

    // Glowing high-voltage cable linking Switch A <-> Switch B
    ctx.strokeStyle = isRestored
      ? "#10b981"
      : bothHeld
        ? "#facc15"
        : oneHeld
          ? "#f59e0b"
          : "rgba(168, 85, 247, 0.55)";
    ctx.lineWidth = bothHeld || isRestored ? 5 : 3;
    if (!isRestored && !bothHeld) {
      ctx.setLineDash([10, 8]);
      ctx.lineDashOffset = -timeSec * (oneHeld ? 70 : 24);
    }
    ctx.beginPath();
    ctx.moveTo(padA.x, padA.y);
    ctx.lineTo(padB.x, padB.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Central HV sync core
    ctx.fillStyle = "#0f172a";
    ctx.strokeStyle = isRestored ? "#10b981" : bothHeld ? "#facc15" : "#a855f7";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sub.x, sub.y, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!isRestored && sub.progress > 0) {
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sub.x, sub.y, 30, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * sub.progress) / 100);
      ctx.stroke();
    }

    // Draw both switch pads
    for (const pad of [padA, padB]) {
      const active = pad.heldByPlayerId !== "";
      const needsPartner = !isRestored && !active && oneHeld;
      const pulse = 0.5 + 0.5 * Math.sin(timeSec * 7);

      ctx.fillStyle = isRestored
        ? "rgba(16, 185, 129, 0.2)"
        : active
          ? "rgba(250, 204, 21, 0.28)"
          : needsPartner
            ? `rgba(245, 158, 11, ${0.18 + pulse * 0.24})`
            : "rgba(168, 85, 247, 0.14)";
      ctx.beginPath();
      ctx.arc(pad.x, pad.y, pad.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = isRestored
        ? "#10b981"
        : active
          ? "#facc15"
          : needsPartner
            ? "#f59e0b"
            : "#a855f7";
      ctx.lineWidth = active || needsPartner ? 3 : 2;
      ctx.stroke();

      ctx.fillStyle = "#f8fafc";
      ctx.font = "700 13px Inter, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(pad.id, pad.x, pad.y + 4);

      if (needsPartner) {
        ctx.fillStyle = "#fde047";
        ctx.font = "700 9px Inter, system-ui, sans-serif";
        ctx.fillText("HOLD E!", pad.x, pad.y + pad.radius + 14);
      }
    }

    // Title & status caption
    ctx.textAlign = "center";
    ctx.font = "700 11px Inter, system-ui, sans-serif";
    ctx.fillStyle = "#e2e8f0";
    ctx.fillText(`${sub.name.toUpperCase()} (2-PLAYER)`, sub.x, sub.y - 44);

    ctx.font = "700 10px Inter, system-ui, sans-serif";
    ctx.fillStyle = isRestored ? "#10b981" : bothHeld ? "#facc15" : "#c084fc";
    const statusLabel = isRestored
      ? "SYNCHRONIZED"
      : bothHeld
        ? `SYNCING ${Math.round(sub.progress)}%`
        : oneHeld
          ? "HOLD BOTH A + B!"
          : "2 PLAYERS: HOLD A + B";
    ctx.fillText(statusLabel, sub.x, sub.y + 46);

    ctx.restore();
  }
}
