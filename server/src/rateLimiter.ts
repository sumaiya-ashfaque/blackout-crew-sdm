export class SlidingWindowRateLimiter {
  private readonly buckets = new Map<string, number[]>();

  constructor(
    private readonly maxEvents: number,
    private readonly windowMs: number,
  ) {}

  allow(key: string, nowMs = Date.now()): boolean {
    const cutoff = nowMs - this.windowMs;
    const prev = this.buckets.get(key) ?? [];
    const active = prev.filter((ts) => ts > cutoff);
    if (active.length >= this.maxEvents) {
      this.buckets.set(key, active);
      return false;
    }
    active.push(nowMs);
    this.buckets.set(key, active);
    return true;
  }

  clear(key: string): void {
    this.buckets.delete(key);
  }
}
