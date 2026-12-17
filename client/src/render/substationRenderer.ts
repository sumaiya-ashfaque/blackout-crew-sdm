export interface RenderSubstationView {
  id: string;
  name: string;
  kind: string;
  x: number;
  y: number;
  radius: number;
  status: string;
  progress: number;
}

export function drawStandardSubstations(
  ctx: CanvasRenderingContext2D,
  substations: readonly RenderSubstationView[],
  timeSec: number,
): void {
  for (const sub of substations) {
    if (sub.kind !== "standard") continue;
    ctx.save();

    const pulse = 0.55 + 0.45 * Math.sin(timeSec * 4.5);
    const isRestored = sub.status === "restored";
    const isBlown = sub.status === "blown";

    const accent = isRestored ? "#10b981" : isBlown ? "#f43f5e" : "#38bdf8";

    // Ambient status halo
    ctx.fillStyle = isRestored
      ? "rgba(16, 185, 129, 0.16)"
      : isBlown
        ? `rgba(244, 63, 94, ${0.12 + pulse * 0.1})`
        : `rgba(56, 189, 248, ${0.14 + pulse * 0.1})`;
    ctx.beginPath();
    ctx.arc(sub.x, sub.y, sub.radius + 14, 0, Math.PI * 2);
    ctx.fill();

    // Transformer chassis
    ctx.fillStyle = "#0f172a";
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(sub.x - 28, sub.y - 24, 56, 48, 8);
    ctx.fill();
    ctx.stroke();

    // Center coil LED
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(sub.x, sub.y, 10, 0, Math.PI * 2);
    ctx.fill();

    // Wiring progress ring
    if (!isRestored && sub.progress > 0) {
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(
        sub.x,
        sub.y,
        sub.radius + 4,
        -Math.PI / 2,
        -Math.PI / 2 + (Math.PI * 2 * sub.progress) / 100,
      );
      ctx.stroke();
    }

    // Labels
    ctx.textAlign = "center";
    ctx.font = "700 11px Inter, system-ui, sans-serif";
    ctx.fillStyle = "#e2e8f0";
    ctx.fillText(sub.name.toUpperCase(), sub.x, sub.y - sub.radius - 10);

    ctx.font = "700 10px Inter, system-ui, sans-serif";
    ctx.fillStyle = accent;
    const statusText = isRestored
      ? "ONLINE"
      : isBlown
        ? "NEEDS FUSE"
        : sub.progress > 0
          ? `WIRING ${Math.round(sub.progress)}%`
          : "HOLD E TO WIRE";
    ctx.fillText(statusText, sub.x, sub.y + sub.radius + 16);

    ctx.restore();
  }
}
