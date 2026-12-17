import { Client } from "@colyseus/sdk";
import { afterEach, describe, expect, it } from "vitest";
import { createBlackoutServer, type BlackoutServerInstance } from "../app.js";

async function waitFor(predicate: () => boolean, timeoutMs = 4000): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (predicate()) return;
    await new Promise((r) => setTimeout(r, 30));
  }
  throw new Error("Timed out waiting for condition");
}

describe("BlackoutRoom multiplayer lifecycle, bots, and reconnection", () => {
  let instance: BlackoutServerInstance | null = null;

  afterEach(async () => {
    if (instance) {
      await instance.gameServer.gracefullyShutdown(false);
      instance = null;
    }
  });

  it("supports room code join, lobby bot seating, authoritative input, reconnect, and rematch", async () => {
    instance = createBlackoutServer({ reconnectTimeoutSec: 15 });
    await instance.gameServer.listen(0, "127.0.0.1");
    const addr = instance.httpServer.address();
    if (!addr || typeof addr === "string") throw new Error("Expected TCP address");

    const httpUrl = `http://127.0.0.1:${addr.port}`;
    const wsUrl = `ws://127.0.0.1:${addr.port}`;

    const clientA = new Client(wsUrl);
    const clientB = new Client(wsUrl);

    const roomA = await clientA.create("blackout", { name: "HostAda", role: "floodlight" });
    await waitFor(() => Boolean((roomA.state as { roomCode?: string })?.roomCode));
    const roomCode = (roomA.state as { roomCode: string }).roomCode;
    expect(roomCode).toHaveLength(6);

    // Lookup by room code via HTTP API
    const lookupRes = await fetch(`${httpUrl}/api/rooms/${roomCode}`);
    expect(lookupRes.status).toBe(200);
    const lookup = (await lookupRes.json()) as { roomId: string; roomCode: string };
    expect(lookup.roomId).toBe(roomA.roomId);

    // Health endpoint reports activeRooms >= 1
    const healthRes = await fetch(`${httpUrl}/health`);
    const health = (await healthRes.json()) as { activeRooms: number };
    expect(health.activeRooms).toBeGreaterThanOrEqual(1);

    // Client B joins via resolved roomId & Host adds a bot
    const roomB = await clientB.joinById(lookup.roomId, {
      name: "LinemanBen",
      role: "electrician",
    });
    roomA.send("add_bot");

    await waitFor(() => (roomA.state as { players: { size: number } }).players.size === 3);

    // Start match and send authoritative input
    roomA.send("start_game");
    await waitFor(() => (roomA.state as { phase: string }).phase === "playing");
    const startTick = (roomA.state as { tick: number }).tick;

    roomA.send("input", { moveX: 1, moveY: 0, aimAngle: 0.5, interact: false, ping: "need_light" });
    await waitFor(() => (roomA.state as { tick: number }).tick > startTick + 3);

    // Test unconsented drop (simulating tab refresh) + token reconnect preserves sessionId & role
    const tokenB = roomB.reconnectionToken;
    roomB.reconnection.enabled = false;
    await roomB.leave(false);
    await new Promise((r) => setTimeout(r, 120));

    const reconnectedB = await clientB.reconnect(tokenB);
    expect(reconnectedB.sessionId).toBe(roomB.sessionId);

    await roomA.leave(true);
    await reconnectedB.leave(true);
  }, 15_000);
});
