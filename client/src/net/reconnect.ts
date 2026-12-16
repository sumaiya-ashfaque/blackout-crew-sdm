export interface StoredReconnectSession {
  roomCode: string;
  reconnectionToken: string;
  savedAtMs: number;
}

const STORAGE_KEY = "blackout_crew_reconnect_v1";
const SESSION_MAX_AGE_MS = 35_000;

export interface MinimalStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function saveReconnectSession(
  session: Omit<StoredReconnectSession, "savedAtMs">,
  storage: MinimalStorage | null = typeof sessionStorage !== "undefined" ? sessionStorage : null,
  nowMs = Date.now(),
): void {
  if (!storage) return;
  try {
    const record: StoredReconnectSession = { ...session, savedAtMs: nowMs };
    storage.setItem(STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Ignore storage quota / private-mode errors
  }
}

export function loadReconnectSession(
  storage: MinimalStorage | null = typeof sessionStorage !== "undefined" ? sessionStorage : null,
  nowMs = Date.now(),
): StoredReconnectSession | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredReconnectSession>;
    if (
      typeof parsed.roomCode !== "string" ||
      typeof parsed.reconnectionToken !== "string" ||
      typeof parsed.savedAtMs !== "number"
    ) {
      return null;
    }
    if (nowMs - parsed.savedAtMs > SESSION_MAX_AGE_MS) {
      storage.removeItem(STORAGE_KEY);
      return null;
    }
    return {
      roomCode: parsed.roomCode,
      reconnectionToken: parsed.reconnectionToken,
      savedAtMs: parsed.savedAtMs,
    };
  } catch {
    return null;
  }
}

export function clearReconnectSession(
  storage: MinimalStorage | null = typeof sessionStorage !== "undefined" ? sessionStorage : null,
): void {
  if (!storage) return;
  try {
    storage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
