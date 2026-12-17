import { describe, expect, it, vi } from "vitest";
import { createShareableInviteLink, getInviteRoomCodeFromUrl, lookupRoomByCode } from "./invite.js";

describe("client invite URL and room code lookup", () => {
  it("builds and extracts ?room=CODE invite links", () => {
    const link = createShareableInviteLink("gr42km", "https://blackout-crew.onrender.com");
    expect(link).toBe("https://blackout-crew.onrender.com/?room=GR42KM");
    expect(getInviteRoomCodeFromUrl("?room=gr42km")).toBe("GR42KM");
    expect(getInviteRoomCodeFromUrl("?room=bad")).toBeNull();
  });

  it("rejects malformed codes before calling fetch and resolves valid codes cleanly", async () => {
    const mockFetch = vi.fn(async () => ({
      ok: true,
      json: async () => ({ roomId: "rm_abc", roomCode: "GR42KM" }),
    })) as unknown as typeof fetch;

    const bad = await lookupRoomByCode("12", "http://localhost:3000", mockFetch);
    expect(bad.ok).toBe(false);
    expect(mockFetch).not.toHaveBeenCalled();

    const ok = await lookupRoomByCode(" gr42km ", "http://localhost:3000", mockFetch);
    expect(ok).toEqual({ ok: true, roomId: "rm_abc", roomCode: "GR42KM" });
    expect(mockFetch).toHaveBeenCalledWith("http://localhost:3000/api/rooms/GR42KM");
  });
});
