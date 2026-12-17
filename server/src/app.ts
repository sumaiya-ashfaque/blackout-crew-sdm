import { existsSync } from "node:fs";
import { createServer, type Server as HttpServer } from "node:http";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { GAME_ID } from "@blackout-crew/shared";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { Server } from "colyseus";
import express, { type Express } from "express";
import { loadServerConfig, type ServerConfig } from "./config.js";
import { RoomCodeRegistry } from "./roomRegistry.js";
import { BlackoutRoom } from "./rooms/BlackoutRoom.js";
import { createSecurityHeadersMiddleware } from "./securityHeaders.js";

export interface BlackoutServerInstance {
  app: Express;
  httpServer: HttpServer;
  gameServer: Server;
  registry: RoomCodeRegistry;
  config: ServerConfig;
  startedAtMs: number;
}

export interface CreateServerOptions {
  config?: ServerConfig;
  clientDistDir?: string;
  reconnectTimeoutSec?: number;
}

const THIS_DIR = dirname(fileURLToPath(import.meta.url));
const DEFAULT_CLIENT_DIST = resolve(THIS_DIR, "../../client/dist");

export function createBlackoutServer(options: CreateServerOptions = {}): BlackoutServerInstance {
  const startedAtMs = Date.now();
  const config = options.config ?? loadServerConfig();
  const registry = new RoomCodeRegistry();

  const app = express();
  app.disable("x-powered-by");
  app.use(createSecurityHeadersMiddleware(config.allowedOrigins));
  app.use(express.json({ limit: "32kb" }));

  app.get("/health", (_req, res) => {
    res.status(200).json({
      ok: true,
      status: "ok",
      game: GAME_ID,
      uptimeSec: Math.floor((Date.now() - startedAtMs) / 1000),
      activeRooms: registry.size(),
    });
  });

  app.get("/api/rooms/:code", (req, res) => {
    const rawCode = String(req.params.code ?? "");
    const roomId = registry.lookup(rawCode);
    if (!roomId) {
      res.status(404).json({ ok: false, error: "Room not found" });
      return;
    }
    const roomCode = registry.codeForRoom(roomId) ?? rawCode.toUpperCase();
    res.status(200).json({ ok: true, roomId, roomCode });
  });

  const clientDistDir = options.clientDistDir ?? DEFAULT_CLIENT_DIST;
  const indexHtml = resolve(clientDistDir, "index.html");
  if (existsSync(indexHtml)) {
    app.use(express.static(clientDistDir));
  }

  const httpServer = createServer(app);
  const gameServer = new Server({
    greet: false,
    gracefullyShutdown: false,
    transport: new WebSocketTransport({
      server: httpServer,
    }),
  });

  gameServer.define("blackout", BlackoutRoom, {
    registry,
    reconnectTimeoutSec: options.reconnectTimeoutSec ?? 30,
  });

  // Fallback for SPA invite links (e.g. /?room=CODE) after Colyseus matchmake routes are mounted
  if (existsSync(indexHtml)) {
    app.get("/", (_req, res) => {
      res.sendFile(indexHtml);
    });
  } else {
    app.get("/", (_req, res) => {
      res
        .status(200)
        .type("html")
        .send(
          "<!doctype html><title>Blackout Crew</title><h1>Blackout Crew Server Online</h1><p>Build client workspace to serve browser UI.</p>",
        );
    });
  }

  return { app, httpServer, gameServer, registry, config, startedAtMs };
}
