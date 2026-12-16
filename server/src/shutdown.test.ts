import { describe, expect, it, vi } from "vitest";
import { createGracefulShutdownHandler } from "./shutdown.js";

describe("graceful server shutdown handler", () => {
  it("invokes gracefullyShutdown once even on duplicate signals and exits 0", async () => {
    const gracefullyShutdown = vi.fn(async () => undefined);
    const onDone = vi.fn();
    const handle = createGracefulShutdownHandler({ gracefullyShutdown }, onDone);

    await Promise.all([handle("SIGTERM"), handle("SIGINT")]);
    expect(gracefullyShutdown).toHaveBeenCalledTimes(1);
    expect(gracefullyShutdown).toHaveBeenCalledWith(false);
    expect(onDone).toHaveBeenCalledWith(0);
  });

  it("exits 1 if shutdown throws", async () => {
    const gracefullyShutdown = vi.fn(async () => {
      throw new Error("boom");
    });
    const onDone = vi.fn();
    const handle = createGracefulShutdownHandler({ gracefullyShutdown }, onDone);

    await handle("SIGTERM");
    expect(onDone).toHaveBeenCalledWith(1);
  });
});
