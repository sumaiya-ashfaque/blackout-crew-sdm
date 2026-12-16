import { createServer, type Server as HttpServer } from "node:http";
import { GAME_ID } from "@blackout-crew/shared";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { Server } from "colyseus";
import express, { type Express } from "express";

export interface BlackoutServerInstance {
  app: Express;
  httpServer: HttpServer;
  gameServer: Server;
  startedAtMs: number;
}

export function createBlackoutServer(): BlackoutServerInstance {
  const startedAtMs = Date.now();
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "32kb" }));

  app.get("/health", (_req, res) => {
    res.status(200).json({
      ok: true,
      status: "ok",
      game: GAME_ID,
      uptimeSec: Math.floor((Date.now() - startedAtMs) / 1000),
    });
  });

  const httpServer = createServer(app);
  const gameServer = new Server({
    transport: new WebSocketTransport({
      server: httpServer,
    }),
  });

  return { app, httpServer, gameServer, startedAtMs };
}
