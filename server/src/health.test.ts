import { afterEach, describe, expect, it } from "vitest";
import { createBlackoutServer, type BlackoutServerInstance } from "./app.js";

describe("server HTTP health, room lookup, and root endpoints", () => {
  let instance: BlackoutServerInstance | null = null;

  afterEach(async () => {
    if (instance) {
      await instance.gameServer.gracefullyShutdown(false);
      instance = null;
    }
  });

  it("responds 200 JSON on GET /health with activeRooms, 404 on unknown room code, and 200 HTML on GET /", async () => {
    instance = createBlackoutServer({ reconnectTimeoutSec: 0 });
    await instance.gameServer.listen(0, "127.0.0.1");

    const address = instance.httpServer.address();
    if (!address || typeof address === "string") {
      throw new Error("Expected TCP server address");
    }

    const baseUrl = `http://127.0.0.1:${address.port}`;

    const healthRes = await fetch(`${baseUrl}/health`);
    expect(healthRes.status).toBe(200);
    expect(healthRes.headers.get("x-content-type-options")).toBe("nosniff");

    const health = (await healthRes.json()) as {
      ok: boolean;
      status: string;
      game: string;
      uptimeSec: number;
      activeRooms: number;
    };
    expect(health.ok).toBe(true);
    expect(health.status).toBe("ok");
    expect(health.game).toBe("blackout-crew");
    expect(health.uptimeSec).toBeGreaterThanOrEqual(0);
    expect(health.activeRooms).toBe(0);

    const missingRoom = await fetch(`${baseUrl}/api/rooms/ZZZZZZ`);
    expect(missingRoom.status).toBe(404);

    const rootRes = await fetch(`${baseUrl}/`);
    expect(rootRes.status).toBe(200);
    const html = await rootRes.text();
    expect(html.toLowerCase()).toContain("blackout crew");
  });
});
