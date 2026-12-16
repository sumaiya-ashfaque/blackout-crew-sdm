import { describe, expect, it } from "vitest";
import {
  clearReconnectSession,
  loadReconnectSession,
  saveReconnectSession,
  type MinimalStorage,
} from "./reconnect.js";

function memoryStorage(): MinimalStorage {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

describe("client reconnection token persistence", () => {
  it("saves, loads, expires, and clears reconnection sessions cleanly", () => {
    const store = memoryStorage();
    saveReconnectSession({ roomCode: "GR42KM", reconnectionToken: "tok-123" }, store, 1000);
    expect(loadReconnectSession(store, 5000)).toEqual({
      roomCode: "GR42KM",
      reconnectionToken: "tok-123",
      savedAtMs: 1000,
    });

    // Expired past 35s window returns null
    expect(loadReconnectSession(store, 50_000)).toBeNull();

    saveReconnectSession({ roomCode: "GR42KM", reconnectionToken: "tok-456" }, store, 60_000);
    clearReconnectSession(store);
    expect(loadReconnectSession(store, 60_100)).toBeNull();
  });
});
