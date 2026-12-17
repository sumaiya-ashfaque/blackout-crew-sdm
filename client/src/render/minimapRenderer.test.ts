import { DOWNTOWN_DISTRICT } from "@blackout-crew/shared";
import { describe, expect, it } from "vitest";
import { computeMinimapRect, projectWorldToMinimap } from "./minimapRenderer.js";

describe("tactical district minimap projection", () => {
  it("anchors the minimap cleanly in the bottom-right viewport corner", () => {
    const rect = computeMinimapRect(1280, 720);
    expect(rect.x).toBeGreaterThan(900);
    expect(rect.y).toBeGreaterThan(500);
    expect(rect.x + rect.w).toBeLessThanOrEqual(1280);
    expect(rect.y + rect.h).toBeLessThanOrEqual(720);
  });

  it("maps world coordinates monotonically inside the inner radar bounds and clamps extremes", () => {
    const rect = computeMinimapRect(1280, 720);
    const origin = projectWorldToMinimap(0, 0, DOWNTOWN_DISTRICT, rect);
    const center = projectWorldToMinimap(
      DOWNTOWN_DISTRICT.width / 2,
      DOWNTOWN_DISTRICT.height / 2,
      DOWNTOWN_DISTRICT,
      rect,
    );
    const far = projectWorldToMinimap(
      DOWNTOWN_DISTRICT.width + 500,
      DOWNTOWN_DISTRICT.height + 500,
      DOWNTOWN_DISTRICT,
      rect,
    );

    expect(center.x).toBeGreaterThan(origin.x);
    expect(center.y).toBeGreaterThan(origin.y);
    expect(far.x).toBeGreaterThan(center.x);
    expect(far.y).toBeGreaterThan(center.y);
    expect(far.x).toBeLessThanOrEqual(rect.x + rect.w);
    expect(far.y).toBeLessThanOrEqual(rect.y + rect.h);
  });
});
