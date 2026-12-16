import { describe, expect, it } from "vitest";
import { loadServerConfig } from "./config.js";

describe("server environment configuration loader", () => {
  it("loads safe defaults when env vars are omitted", () => {
    const cfg = loadServerConfig({});
    expect(cfg).toEqual({
      port: 3000,
      host: "0.0.0.0",
      nodeEnv: "development",
      allowedOrigins: [],
    });
  });

  it("parses custom PORT, HOST, NODE_ENV, and ALLOWED_ORIGINS", () => {
    const cfg = loadServerConfig({
      PORT: "8080",
      HOST: "127.0.0.1",
      NODE_ENV: "production",
      ALLOWED_ORIGINS: "https://a.example, https://b.example ",
    });
    expect(cfg).toEqual({
      port: 8080,
      host: "127.0.0.1",
      nodeEnv: "production",
      allowedOrigins: ["https://a.example", "https://b.example"],
    });
  });

  it("throws on invalid PORT values", () => {
    expect(() => loadServerConfig({ PORT: "not-a-port" })).toThrow(/Invalid PORT/i);
    expect(() => loadServerConfig({ PORT: "99999" })).toThrow(/Invalid PORT/i);
  });
});
