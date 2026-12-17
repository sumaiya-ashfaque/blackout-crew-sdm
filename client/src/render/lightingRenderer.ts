import { getRoleSpec, type DistrictMap, type Role } from "@blackout-crew/shared";
import type { CameraState } from "./camera.js";

export interface LightPlayerView {
  x: number;
  y: number;
  aimAngle: number;
  role: Role;
  connected: boolean;
  stunTimerSec: number;
}

export interface LightSubstationView {
  x: number;
  y: number;
  status: string;
}

export class DynamicLightingRenderer {
  private maskCanvas: HTMLCanvasElement | null = null;
  private maskCtx: CanvasRenderingContext2D | null = null;

  private ensureMask(width: number, height: number): CanvasRenderingContext2D | null {
    if (typeof document === "undefined") return null;
    if (!this.maskCanvas) {
      this.maskCanvas = document.createElement("canvas");
      this.maskCtx = this.maskCanvas.getContext("2d");
    }
    if (this.maskCanvas.width !== width || this.maskCanvas.height !== height) {
      this.maskCanvas.width = width;
      this.maskCanvas.height = height;
    }
    return this.maskCtx;
  }

  /**
   * Draw warm additive floodlight beam highlights in world space BEFORE darkness mask.
   */
  drawBeamOverlays(ctx: CanvasRenderingContext2D, players: readonly LightPlayerView[]): void {
    for (const p of players) {
      if (!p.connected || p.stunTimerSec > 0) continue;
      const spec = getRoleSpec(p.role);
      const grad = ctx.createRadialGradient(p.x, p.y, 12, p.x, p.y, spec.beamRange);
      if (p.role === "floodlight") {
        grad.addColorStop(0, "rgba(254, 240, 138, 0.34)");
        grad.addColorStop(0.6, "rgba(245, 158, 11, 0.14)");
        grad.addColorStop(1, "rgba(245, 158, 11, 0)");
      } else if (p.role === "relay") {
        grad.addColorStop(0, "rgba(103, 232, 249, 0.25)");
        grad.addColorStop(1, "rgba(56, 189, 248, 0)");
      } else {
        grad.addColorStop(0, "rgba(226, 232, 240, 0.16)");
        grad.addColorStop(1, "rgba(226, 232, 240, 0)");
      }

      ctx.save();
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.arc(
        p.x,
        p.y,
        spec.beamRange,
        p.aimAngle - spec.beamHalfAngleRad,
        p.aimAngle + spec.beamHalfAngleRad,
      );
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  /**
   * Composite the atmospheric blackout darkness mask in screen space with light cones punched out.
   */
  drawDarknessMask(
    targetCtx: CanvasRenderingContext2D,
    viewportWidth: number,
    viewportHeight: number,
    camera: CameraState,
    players: readonly LightPlayerView[],
    substations: readonly LightSubstationView[],
    map: DistrictMap,
    surgeActive: boolean,
  ): void {
    const w = Math.max(1, Math.floor(viewportWidth));
    const h = Math.max(1, Math.floor(viewportHeight));
    const mCtx = this.ensureMask(w, h);
    if (!mCtx || !this.maskCanvas) return;

    mCtx.save();
    mCtx.globalCompositeOperation = "source-over";
    mCtx.clearRect(0, 0, w, h);
    mCtx.fillStyle = surgeActive ? "rgba(4, 6, 18, 0.74)" : "rgba(5, 10, 22, 0.64)";
    mCtx.fillRect(0, 0, w, h);

    // Transform mask into world space matching camera
    mCtx.scale(camera.zoom, camera.zoom);
    mCtx.translate(-camera.x, -camera.y);
    mCtx.globalCompositeOperation = "destination-out";

    const punchCircle = (cx: number, cy: number, radius: number, strength = 1) => {
      const grad = mCtx.createRadialGradient(cx, cy, radius * 0.12, cx, cy, radius);
      grad.addColorStop(0, `rgba(0, 0, 0, ${strength})`);
      grad.addColorStop(0.65, `rgba(0, 0, 0, ${strength * 0.65})`);
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      mCtx.fillStyle = grad;
      mCtx.beginPath();
      mCtx.arc(cx, cy, radius, 0, Math.PI * 2);
      mCtx.fill();
    };

    // Soft worklamps at fuse depots
    for (const depot of map.fuseDepots) {
      punchCircle(depot.x, depot.y, 125, 0.82);
    }

    // Restored substations permanently illuminate their neighborhood
    for (const sub of substations) {
      if (sub.status === "restored") {
        punchCircle(sub.x, sub.y, 275, 0.96);
      } else {
        punchCircle(sub.x, sub.y, 118, 0.58);
      }
    }

    // Player personal visibility halo + directional light cones
    for (const p of players) {
      if (!p.connected) continue;
      punchCircle(p.x, p.y, 112, 0.9);
      if (p.stunTimerSec > 0) continue;

      const spec = getRoleSpec(p.role);
      const coneGrad = mCtx.createRadialGradient(p.x, p.y, 10, p.x, p.y, spec.beamRange);
      coneGrad.addColorStop(0, "rgba(0, 0, 0, 1)");
      coneGrad.addColorStop(0.75, "rgba(0, 0, 0, 0.88)");
      coneGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      mCtx.fillStyle = coneGrad;
      mCtx.beginPath();
      mCtx.moveTo(p.x, p.y);
      mCtx.arc(
        p.x,
        p.y,
        spec.beamRange,
        p.aimAngle - spec.beamHalfAngleRad * 1.08,
        p.aimAngle + spec.beamHalfAngleRad * 1.08,
      );
      mCtx.closePath();
      mCtx.fill();
    }

    mCtx.restore();

    targetCtx.save();
    targetCtx.setTransform(1, 0, 0, 1, 0, 0);
    targetCtx.drawImage(this.maskCanvas, 0, 0, targetCtx.canvas.width, targetCtx.canvas.height);
    targetCtx.restore();
  }
}
