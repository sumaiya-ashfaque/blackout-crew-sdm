import { describe, expect, it } from "vitest";
import { createRng } from "./rng.js";

describe("seeded deterministic PRNG", () => {
  it("produces identical sequences for the same seed", () => {
    const a = createRng(1337);
    const b = createRng(1337);
    const seqA = Array.from({ length: 10 }, () => a.next());
    const seqB = Array.from({ length: 10 }, () => b.next());
    expect(seqA).toEqual(seqB);
    expect(a.getState()).toBe(b.getState());
  });

  it("produces different sequences for different seeds within [0, 1)", () => {
    const a = createRng(1);
    const b = createRng(2);
    const valsA = Array.from({ length: 8 }, () => a.next());
    const valsB = Array.from({ length: 8 }, () => b.next());
    expect(valsA).not.toEqual(valsB);
    for (const v of valsA) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it("generates bounded integers and picks deterministically", () => {
    const rng = createRng(42);
    for (let i = 0; i < 50; i++) {
      const n = rng.int(3, 7);
      expect(n).toBeGreaterThanOrEqual(3);
      expect(n).toBeLessThanOrEqual(7);
      expect(Number.isInteger(n)).toBe(true);
    }
    expect(rng.pick(["alpha", "beta", "gamma"])).toMatch(/^(alpha|beta|gamma)$/);
    expect(() => rng.pick([])).toThrow(/empty array/i);
  });
});
