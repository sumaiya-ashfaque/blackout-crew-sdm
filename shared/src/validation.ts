import { PING_KINDS, ROLES, type PingKind, type PlayerInput, type Role } from "./types.js";

const ROLE_SET = new Set<string>(ROLES);
const PING_SET = new Set<string>(PING_KINDS);

function clampFinite(value: unknown, min: number, max: number, fallback = 0): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, value));
}

export function isValidRole(value: unknown): value is Role {
  return typeof value === "string" && ROLE_SET.has(value);
}

export function isValidPingKind(value: unknown): value is PingKind {
  return typeof value === "string" && PING_SET.has(value);
}

export function sanitizePlayerName(raw: unknown, fallback = "Crew"): string {
  if (typeof raw !== "string") return fallback;
  const trimmed = raw
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 18);
  return trimmed.length > 0 ? trimmed : fallback;
}

export function sanitizePlayerInput(raw: unknown): PlayerInput {
  if (!raw || typeof raw !== "object") {
    return { moveX: 0, moveY: 0, aimAngle: 0, interact: false, ping: null };
  }
  const obj = raw as Record<string, unknown>;
  const moveX = clampFinite(obj.moveX, -1, 1, 0);
  const moveY = clampFinite(obj.moveY, -1, 1, 0);
  const rawAim =
    typeof obj.aimAngle === "number" && Number.isFinite(obj.aimAngle) ? obj.aimAngle : 0;
  // Normalize angle to [-PI, PI]
  const aimAngle = Math.atan2(Math.sin(rawAim), Math.cos(rawAim));
  const interact = Boolean(obj.interact);
  const ping = isValidPingKind(obj.ping) ? obj.ping : null;

  return { moveX, moveY, aimAngle, interact, ping };
}
