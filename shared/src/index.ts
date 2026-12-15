export const GAME_ID = "blackout-crew" as const;
export const GAME_TITLE = "Blackout Crew" as const;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 4;
export const TICK_RATE_HZ = 20;
export const FIXED_DT_SEC = 1 / TICK_RATE_HZ;

export * from "./types.js";
