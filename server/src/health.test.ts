import { afterEach, describe, expect, it } from "vitest";
import { createBlackoutServer, type BlackoutServerInstance } from "./app.js";

describe("Blackout Crew server /health endpoint", () => {
  let instance: BlackoutServerInstance | null = null;

  afterEach(async () => {
    if (instance) {
      await instance.gameServer.gracefullyShutdown(false);
      instance = null;
    }
  });

  it("answers HTTP 200 with structured JSON readiness payload on GET /health", async () => {
    instance = createBlackoutServer();
    await instance.gameServer.listen(0, "127.0.0.1");
    const addr = instance.httpServer.address();
    if (!addr || typeof addr === "string") {
      throw new Error("Expected bound TCP address");
    }

    const res = await fetch(`http://127.0.0.1:${addr.port}/health`);
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      ok: boolean;
      status: string;
      game: string;
      uptimeSec: number;
    };
    expect(body.ok).toBe(true);
    expect(body.status).toBe("ok");
    expect(body.game).toBe("blackout-crew");
    expect(typeof body.uptimeSec).toBe("number");
  });
});
