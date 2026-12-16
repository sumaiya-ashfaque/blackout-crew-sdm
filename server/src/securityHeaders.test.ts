import type { NextFunction, Request, Response } from "express";
import { describe, expect, it, vi } from "vitest";
import { createSecurityHeadersMiddleware } from "./securityHeaders.js";

function mockRes() {
  const headers: Record<string, string> = {};
  let statusCode = 200;
  let ended = false;
  const res = {
    setHeader(k: string, v: string) {
      headers[k] = v;
    },
    status(code: number) {
      statusCode = code;
      return res;
    },
    end() {
      ended = true;
      return res;
    },
  } as unknown as Response;
  return { res, headers, getStatus: () => statusCode, isEnded: () => ended };
}

describe("server security headers and CORS allowlist middleware", () => {
  it("sets defensive headers and allows configured CORS origins only", () => {
    const mw = createSecurityHeadersMiddleware(["https://blackout.example"]);
    const next = vi.fn() as unknown as NextFunction;

    const okMock = mockRes();
    mw(
      { method: "GET", headers: { origin: "https://blackout.example" } } as Request,
      okMock.res,
      next,
    );
    expect(okMock.headers["X-Content-Type-Options"]).toBe("nosniff");
    expect(okMock.headers["X-Frame-Options"]).toBe("DENY");
    expect(okMock.headers["Access-Control-Allow-Origin"]).toBe("https://blackout.example");
    expect(next).toHaveBeenCalledTimes(1);

    const blockedMock = mockRes();
    mw(
      { method: "GET", headers: { origin: "https://evil.example" } } as Request,
      blockedMock.res,
      next,
    );
    expect(blockedMock.headers["Access-Control-Allow-Origin"]).toBeUndefined();
  });

  it("answers OPTIONS preflight with 204", () => {
    const mw = createSecurityHeadersMiddleware();
    const next = vi.fn() as unknown as NextFunction;
    const preflight = mockRes();
    mw(
      { method: "OPTIONS", headers: { origin: "http://localhost:5173" } } as Request,
      preflight.res,
      next,
    );
    expect(preflight.getStatus()).toBe(204);
    expect(preflight.isEnded()).toBe(true);
    expect(next).not.toHaveBeenCalled();
  });
});
