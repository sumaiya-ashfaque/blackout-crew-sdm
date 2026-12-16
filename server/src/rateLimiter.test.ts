import { describe, expect, it } from "vitest";
import { SlidingWindowRateLimiter } from "./rateLimiter.js";

describe("SlidingWindowRateLimiter", () => {
  it("allows bursts up to maxEvents, throttles excess, and refills after window expires", () => {
    const limiter = new SlidingWindowRateLimiter(3, 1000);
    expect(limiter.allow("c1", 100)).toBe(true);
    expect(limiter.allow("c1", 200)).toBe(true);
    expect(limiter.allow("c1", 300)).toBe(true);
    expect(limiter.allow("c1", 400)).toBe(false);

    // Independent client key is unaffected
    expect(limiter.allow("c2", 400)).toBe(true);

    // After first event ages past 1000ms window, new event succeeds
    expect(limiter.allow("c1", 1150)).toBe(true);

    limiter.clear("c1");
    expect(limiter.allow("c1", 1151)).toBe(true);
  });
});
