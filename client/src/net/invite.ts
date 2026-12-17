import {
  buildInviteUrl,
  extractRoomCodeFromSearch,
  isValidRoomCode,
  normalizeRoomCode,
} from "@blackout-crew/shared";
import { resolveHttpOrigin } from "./client.js";

export interface RoomLookupResult {
  ok: boolean;
  roomId?: string;
  roomCode?: string;
  error?: string;
}

export function getInviteRoomCodeFromUrl(search: string = window.location.search): string | null {
  return extractRoomCodeFromSearch(search);
}

export function createShareableInviteLink(
  roomCode: string,
  origin: string = window.location.origin,
): string {
  return buildInviteUrl(origin, roomCode);
}

export async function lookupRoomByCode(
  rawCode: string,
  httpOrigin: string = resolveHttpOrigin(window.location),
  fetchImpl: typeof fetch = fetch,
): Promise<RoomLookupResult> {
  const code = normalizeRoomCode(rawCode);
  if (!isValidRoomCode(code)) {
    return { ok: false, error: "Room code must be 6 letters/numbers (e.g. GR42KM)." };
  }

  try {
    const res = await fetchImpl(`${httpOrigin}/api/rooms/${encodeURIComponent(code)}`);
    if (!res.ok) {
      return { ok: false, error: `No active room found for code "${code}".` };
    }
    const data = (await res.json()) as { roomId?: string; roomCode?: string };
    if (!data.roomId) {
      return { ok: false, error: `Room "${code}" is no longer available.` };
    }
    return { ok: true, roomId: data.roomId, roomCode: data.roomCode ?? code };
  } catch {
    return { ok: false, error: "Could not reach game server. Please try again." };
  }
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to execCommand fallback
  }
  return false;
}
