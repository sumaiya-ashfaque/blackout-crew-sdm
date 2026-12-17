import { describe, expect, it } from "vitest";
import { renderControlsOverlayHtml } from "./controlsOverlay.js";

describe("controls overlay modal", () => {
  it("returns empty markup when hidden", () => {
    expect(renderControlsOverlayHtml(false)).toBe("");
  });

  it("renders keybindings, cooperative rules, and all three crew roles when visible", () => {
    const html = renderControlsOverlayHtml(true);
    expect(html).toContain("Controls & Cooperative Guide");
    expect(html).toContain("WASD");
    expect(html).toContain("Dual-Breaker Substations");
    expect(html).toContain("Floodlight");
    expect(html).toContain("Electrician");
    expect(html).toContain("Relay Tech");
  });
});
