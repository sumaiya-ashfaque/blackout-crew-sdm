export interface RenderShadowView {
  id: string;
  x: number;
  y: number;
  radius: number;
  frozen: boolean;
}

export function drawShadows(
  ctx: CanvasRenderingContext2D,
  shadows: readonly RenderShadowView[],
  timeSec: number,
): void {
  for (const sh of shadows) {
    ctx.save();
    if (sh.frozen) {
      // Icy crystallized frozen silhouette
      ctx.fillStyle = "rgba(56, 189, 248, 0.25)";
      ctx.beginPath();
      ctx.arc(sh.x, sh.y, sh.radius + 9, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#0ea5e9";
      ctx.strokeStyle = "#e0f2fe";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + 0.3;
        const px = sh.x + Math.cos(a) * sh.radius;
        const py = sh.y + Math.sin(a) * sh.radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#bae6fd";
      ctx.font = "700 9px Inter, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("FROZEN", sh.x, sh.y - sh.radius - 8);
    } else {
      // Stalking dark-violet storm anomaly
      const wobble = Math.sin(timeSec * 7 + sh.x) * 3;
      ctx.fillStyle = "rgba(126, 34, 206, 0.3)";
      ctx.beginPath();
      ctx.arc(sh.x, sh.y, sh.radius + 10 + wobble * 0.5, 0, Math.PI * 2);
      ctx.fill();

      // Orbiting tendrils
      ctx.strokeStyle = "rgba(192, 132, 252, 0.7)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 5; i++) {
        const angle = timeSec * 2.8 + (i * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.moveTo(sh.x, sh.y);
        ctx.lineTo(
          sh.x + Math.cos(angle) * (sh.radius + 9),
          sh.y + Math.sin(angle) * (sh.radius + 9),
        );
        ctx.stroke();
      }

      // Dark core
      ctx.fillStyle = "#1e1035";
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sh.x, sh.y, sh.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Glowing hostile eyes
      ctx.fillStyle = "#fb7185";
      ctx.beginPath();
      ctx.arc(sh.x - 6, sh.y - 3, 3, 0, Math.PI * 2);
      ctx.arc(sh.x + 6, sh.y - 3, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
