import { describe, expect, it } from "vitest";
import { ProceduralSfx } from "./sfx.js";

describe("procedural Web Audio SFX controller", () => {
  it("tracks mute toggle state and safely no-ops in headless environments", () => {
    const sfx = new ProceduralSfx();
    expect(sfx.isMuted()).toBe(false);
    expect(sfx.toggleMute()).toBe(true);
    expect(sfx.isMuted()).toBe(true);
    sfx.setMuted(false);
    expect(sfx.isMuted()).toBe(false);

    // Must not throw when window/AudioContext is unavailable in Node unit tests
    expect(() => sfx.play("breaker_locked")).not.toThrow();
    expect(() => sfx.play("victory")).not.toThrow();
  });
});
