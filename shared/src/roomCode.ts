/** Unambiguous uppercase alphabet (omits 0, O, 1, I, L). */
export const ROOM_CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const ROOM_CODE_LENGTH = 6;

const ROOM_CODE_RE = /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$/;

export function generateRoomCode(random: () => number = Math.random): string {
  let code = "";
  for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
    const idx = Math.floor(random() * ROOM_CODE_ALPHABET.length);
    code += ROOM_CODE_ALPHABET[idx] ?? "2";
  }
  return code;
}

export function normalizeRoomCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

export function isValidRoomCode(raw: string): boolean {
  return ROOM_CODE_RE.test(normalizeRoomCode(raw));
}

export function extractRoomCodeFromSearch(search: string): string | null {
  const params = new URLSearchParams(search.startsWith("?") ? search : `?${search}`);
  const raw = params.get("room");
  if (!raw) return null;
  const normalized = normalizeRoomCode(raw);
  return isValidRoomCode(normalized) ? normalized : null;
}

export function buildInviteUrl(origin: string, roomCode: string): string {
  const cleanOrigin = origin.replace(/\/+$/, "");
  const code = normalizeRoomCode(roomCode);
  return `${cleanOrigin}/?room=${encodeURIComponent(code)}`;
}
