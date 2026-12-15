import { describe, expect, it } from "vitest";
import {
  ROOM_CODE_LENGTH,
  buildInviteUrl,
  extractRoomCodeFromSearch,
  generateRoomCode,
  isValidRoomCode,
  normalizeRoomCode,
} from "./roomCode.js";

describe("room code generation and invite link parsing", () => {
  it("generates valid 6-character unambiguous room codes", () => {
    let step = 0;
    const fakeRandom = () => {
      step = (step + 0.17) % 1;
      return step;
    };
    const code = generateRoomCode(fakeRandom);
    expect(code).toHaveLength(ROOM_CODE_LENGTH);
    expect(isValidRoomCode(code)).toBe(true);
    expect(code).not.toMatch(/[0O1IL]/);
  });

  it("normalizes user input and rejects malformed codes", () => {
    expect(normalizeRoomCode("  gr-24km  ")).toBe("GR24KM");
    expect(isValidRoomCode("  gr24km ")).toBe(true);
    expect(isValidRoomCode("O01ILX")).toBe(false);
    expect(isValidRoomCode("ABC")).toBe(false);
  });

  it("builds and extracts ?room=CODE invite URLs", () => {
    const url = buildInviteUrl("https://blackout-crew.onrender.com/", "gr24km");
    expect(url).toBe("https://blackout-crew.onrender.com/?room=GR24KM");
    expect(extractRoomCodeFromSearch("?room=gr24km&ref=copy")).toBe("GR24KM");
    expect(extractRoomCodeFromSearch("?room=bad")).toBeNull();
    expect(extractRoomCodeFromSearch("")).toBeNull();
  });
});
