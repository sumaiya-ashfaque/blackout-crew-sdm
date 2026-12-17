import { Client } from "@colyseus/sdk";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createBlackoutServer, type BlackoutServerInstance } from "../app.js";
import { BlackoutRoom } from "../rooms/BlackoutRoom.js";

async function waitFor(predicate: () => boolean, timeoutMs = 4000): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (predicate()) return;
    await new Promise((r) => setTimeout(r, 30));
  }
  throw new Error("Timed out waiting for condition");
}

describe("bot rule parity inside live BlackoutRoom", () => {
  let instance: BlackoutServerInstance | null = null;

  afterEach(async () => {
    vi.restoreAllMocks();
    if (instance) {
      await instance.gameServer.gracefullyShutdown(false);
      instance = null;
    }
  });

  it("routes all bot actions strictly through handlePlayerInput just like human clients", async () => {
    const spy = vi.spyOn(BlackoutRoom.prototype, "handlePlayerInput");

    instance = createBlackoutServer({ reconnectTimeoutSec: 0 });
    await instance.gameServer.listen(0, "127.0.0.1");
    const addr = instance.httpServer.address();
    if (!addr || typeof addr === "string") throw new Error("Expected TCP address");

    const client = new Client(`ws://127.0.0.1:${addr.port}`);
    const room = await client.create("blackout", { name: "Ada", role: "floodlight" });
    await waitFor(() => Boolean((room.state as { players?: { size: number } })?.players));
    room.send("add_bot");
    await waitFor(() => (room.state as { players?: { size: number } })?.players?.size === 2);

    room.send("start_game");
    await waitFor(
      () =>
        (room.state as { phase?: string; tick?: number })?.phase === "playing" &&
        ((room.state as { tick?: number })?.tick ?? 0) >= 4,
    );

    // Send a human input as well
    room.send("input", { moveX: 1, moveY: 0, aimAngle: 0, interact: false });
    await waitFor(() => spy.mock.calls.some(([id]) => id === room.sessionId));

    const botCalls = spy.mock.calls.filter(([id]) => id.startsWith("bot-"));
    const humanCalls = spy.mock.calls.filter(([id]) => id === room.sessionId);

    expect(botCalls.length).toBeGreaterThanOrEqual(3);
    expect(humanCalls.length).toBeGreaterThanOrEqual(1);

    await room.leave(true);
  }, 15_000);
});
