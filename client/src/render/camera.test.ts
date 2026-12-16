import { describe, expect, it } from "vitest";
import { computeCameraState, screenToWorld } from "./camera.js";

describe("client responsive viewport camera and coordinate mapping", () => {
  it("centers camera cleanly on target and clamps within world bounds", () => {
    const cam = computeCameraState(0, 0, 1280, 720, 1600, 1000);
    expect(cam.zoom).toBeGreaterThan(0.7);
    expect(cam.x).toBeGreaterThanOrEqual(0);
    expect(cam.y).toBeGreaterThanOrEqual(0);

    const farCam = computeCameraState(1600, 1000, 1280, 720, 1600, 1000);
    expect(farCam.x + farCam.viewWidth).toBeLessThanOrEqual(1600.01);
    expect(farCam.y + farCam.viewHeight).toBeLessThanOrEqual(1000.01);
  });

  it("converts screen coordinates accurately back into world space", () => {
    const cam = computeCameraState(800, 500, 1280, 720, 1600, 1000);
    const center = screenToWorld(640, 360, 0, 0, cam);
    expect(center.x).toBeCloseTo(800, 1);
    expect(center.y).toBeCloseTo(500, 1);
  });
});
