import { describe, expect, it } from "vitest";
import { formatMissionTime, renderHudActionsHtml, renderHudHtml } from "./hud.js";

describe("mission HUD formatting and markup", () => {
  it("formats elapsed mission seconds as MM:SS and clamps negative values", () => {
    expect(formatMissionTime(-5)).toBe("00:00");
    expect(formatMissionTime(0)).toBe("00:00");
    expect(formatMissionTime(65)).toBe("01:05");
    expect(formatMissionTime(185.9)).toBe("03:05");
  });

  it("renders battery percentage, substation progress, storm banners, and hint pill", () => {
    const html = renderHudHtml({
      roomCode: "AB34CD",
      batteryPct: 22,
      elapsedSec: 95,
      substations: [
        { id: "sub-1", name: "North", kind: "standard", status: "restored" },
        { id: "sub-2", name: "Central", kind: "dual_breaker", status: "blown" },
      ],
      stormWarningSec: 0,
      stormActiveSec: 6.2,
      hint: "Aim Floodlight to freeze shadows",
      muted: false,
      reconnecting: true,
      copiedRoom: false,
      localRole: "electrician",
      carryingFuse: true,
    });

    expect(html).toContain("22%");
    expect(html).toContain("critical");
    expect(html).toContain("SUBSTATIONS 1/2");
    expect(html).toContain("01:35");
    expect(html).toContain("Room AB34CD");
    expect(html).toContain("STORM SURGE ACTIVE (7s)");
    expect(html).toContain("reconnecting to your crew");
    expect(html).toContain("Aim Floodlight to freeze shadows");
    expect(html).toContain("YOU: ELECTRICIAN");
    expect(html).toContain("CARRYING FUSE");
    expect(html).toContain("hud-controls-corner");
    expect(html).toContain("btn-hud-leave");
  });

  it("keeps action button markup stable across timer and battery updates so clicks are never dropped", () => {
    const actionsA = renderHudActionsHtml({ roomCode: "AB34CD", copiedRoom: false, muted: false });
    const actionsB = renderHudActionsHtml({ roomCode: "AB34CD", copiedRoom: false, muted: false });
    expect(actionsA).toBe(actionsB);
    expect(actionsA).toContain('id="btn-hud-leave"');
    expect(actionsA).toContain('type="button"');
  });
});
