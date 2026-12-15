/**
 * Deterministic Mulberry32 PRNG for reproducible simulation and tests.
 */
export interface SeededRng {
  /** Next float in [0, 1) */
  next(): number;
  /** Next integer in [min, max] inclusive */
  int(min: number, max: number): number;
  /** Pick a deterministic element from a non-empty array */
  pick<T>(items: readonly T[]): T;
  /** Current internal 32-bit state */
  getState(): number;
}

export function createRng(seed: number): SeededRng {
  let state = seed >>> 0;

  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const int = (min: number, max: number): number => {
    const lo = Math.ceil(Math.min(min, max));
    const hi = Math.floor(Math.max(min, max));
    return lo + Math.floor(next() * (hi - lo + 1));
  };

  const pick = <T>(items: readonly T[]): T => {
    if (items.length === 0) {
      throw new Error("Cannot pick from an empty array");
    }
    const index = Math.floor(next() * items.length);
    return items[index] as T;
  };

  return {
    next,
    int,
    pick,
    getState: () => state,
  };
}
