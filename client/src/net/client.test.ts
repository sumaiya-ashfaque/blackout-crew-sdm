import { describe, expect, it } from "vitest";
import { resolveHttpOrigin, resolveServerEndpoint } from "./client.js";

describe("client Colyseus endpoint resolution", () => {
  it("maps Vite local dev server (5173) to local Colyseus server (3000)", () => {
    const devLoc = {
      protocol: "http:",
      hostname: "localhost",
      port: "5173",
      host: "localhost:5173",
      origin: "http://localhost:5173",
    };
    expect(resolveServerEndpoint(devLoc)).toBe("ws://localhost:3000");
    expect(resolveHttpOrigin(devLoc)).toBe("http://localhost:3000");
  });

  it("uses same-origin wss/https in production deployment", () => {
    const prodLoc = {
      protocol: "https:",
      hostname: "blackout-crew.onrender.com",
      port: "",
      host: "blackout-crew.onrender.com",
      origin: "https://blackout-crew.onrender.com",
    };
    expect(resolveServerEndpoint(prodLoc)).toBe("wss://blackout-crew.onrender.com");
    expect(resolveHttpOrigin(prodLoc)).toBe("https://blackout-crew.onrender.com");
  });
});
