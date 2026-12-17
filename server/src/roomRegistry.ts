import { generateRoomCode, isValidRoomCode, normalizeRoomCode } from "@blackout-crew/shared";

export class RoomCodeRegistry {
  private readonly codeToRoomId = new Map<string, string>();
  private readonly roomIdToCode = new Map<string, string>();

  register(roomId: string, random: () => number = Math.random): string {
    const existing = this.roomIdToCode.get(roomId);
    if (existing) return existing;

    for (let attempt = 0; attempt < 32; attempt++) {
      const code = generateRoomCode(random);
      if (!this.codeToRoomId.has(code)) {
        this.codeToRoomId.set(code, roomId);
        this.roomIdToCode.set(roomId, code);
        return code;
      }
    }
    throw new Error("Unable to allocate a unique room code");
  }

  lookup(rawCode: string): string | null {
    const normalized = normalizeRoomCode(rawCode);
    if (!isValidRoomCode(normalized)) return null;
    return this.codeToRoomId.get(normalized) ?? null;
  }

  codeForRoom(roomId: string): string | null {
    return this.roomIdToCode.get(roomId) ?? null;
  }

  unregister(roomId: string): void {
    const code = this.roomIdToCode.get(roomId);
    if (!code) return;
    this.roomIdToCode.delete(roomId);
    this.codeToRoomId.delete(code);
  }

  size(): number {
    return this.codeToRoomId.size;
  }
}
