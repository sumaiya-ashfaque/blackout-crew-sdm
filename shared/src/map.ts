import type { FuseDepot, Rect, SubstationState, Vec2 } from "./types.js";

export const MAP_WIDTH = 1600;
export const MAP_HEIGHT = 1000;
export const MAP_PADDING = 24;

export interface DistrictMap {
  width: number;
  height: number;
  obstacles: readonly Rect[];
  fuseDepots: readonly FuseDepot[];
  spawnPoints: readonly Vec2[];
  shadowSpawns: readonly Vec2[];
}

export const DISTRICT_OBSTACLES: readonly Rect[] = [
  { id: "blk-nw", x: 180, y: 150, w: 220, h: 160, label: "North Wharf" },
  { id: "blk-n", x: 640, y: 120, w: 320, h: 140, label: "Civic Hall" },
  { id: "blk-ne", x: 1200, y: 150, w: 220, h: 160, label: "East Depot Annex" },
  { id: "blk-w", x: 170, y: 450, w: 190, h: 180, label: "West Foundry" },
  { id: "blk-e", x: 1240, y: 450, w: 190, h: 180, label: "Metro Exchange" },
  { id: "blk-sw", x: 200, y: 740, w: 230, h: 140, label: "Old Mill" },
  { id: "blk-s", x: 650, y: 740, w: 300, h: 140, label: "South Transit" },
  { id: "blk-se", x: 1170, y: 740, w: 230, h: 140, label: "Waterworks" },
] as const;

export const FUSE_DEPOTS: readonly FuseDepot[] = [
  { id: "depot-west", name: "West Fuse Depot", x: 490, y: 530, radius: 44 },
  { id: "depot-east", name: "East Fuse Depot", x: 1110, y: 530, radius: 44 },
] as const;

export const PLAYER_SPAWNS: readonly Vec2[] = [
  { x: 755, y: 515 },
  { x: 845, y: 515 },
  { x: 755, y: 585 },
  { x: 845, y: 585 },
] as const;

export const SHADOW_SPAWNS: readonly Vec2[] = [
  { x: 90, y: 90 },
  { x: 1510, y: 90 },
  { x: 90, y: 910 },
  { x: 1510, y: 910 },
] as const;

export const DOWNTOWN_DISTRICT: DistrictMap = {
  width: MAP_WIDTH,
  height: MAP_HEIGHT,
  obstacles: DISTRICT_OBSTACLES,
  fuseDepots: FUSE_DEPOTS,
  spawnPoints: PLAYER_SPAWNS,
  shadowSpawns: SHADOW_SPAWNS,
};

export function createInitialSubstations(): SubstationState[] {
  return [
    {
      id: "sub-1",
      name: "North Plaza Relay",
      kind: "standard",
      x: 520,
      y: 210,
      radius: 44,
      status: "blown",
      progress: 0,
    },
    {
      id: "sub-2",
      name: "West Conduit",
      kind: "standard",
      x: 540,
      y: 810,
      radius: 44,
      status: "blown",
      progress: 0,
    },
    {
      id: "sub-3",
      name: "Northeast HV Grid",
      kind: "dual_breaker",
      x: 1080,
      y: 210,
      radius: 46,
      status: "needs_wiring",
      progress: 0,
      breakers: [
        { id: "A", x: 1018, y: 210, radius: 34, heldByPlayerId: null },
        { id: "B", x: 1142, y: 210, radius: 34, heldByPlayerId: null },
      ],
    },
    {
      id: "sub-4",
      name: "East Transformer",
      kind: "standard",
      x: 1060,
      y: 810,
      radius: 44,
      status: "blown",
      progress: 0,
    },
    {
      id: "sub-5",
      name: "Central HV Core",
      kind: "dual_breaker",
      x: 800,
      y: 360,
      radius: 46,
      status: "needs_wiring",
      progress: 0,
      breakers: [
        { id: "A", x: 725, y: 360, radius: 34, heldByPlayerId: null },
        { id: "B", x: 875, y: 360, radius: 34, heldByPlayerId: null },
      ],
    },
  ];
}

export function circleIntersectsRect(cx: number, cy: number, radius: number, rect: Rect): boolean {
  const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy < radius * radius;
}

export function isPointWalkable(
  x: number,
  y: number,
  radius = 18,
  map: DistrictMap = DOWNTOWN_DISTRICT,
): boolean {
  if (
    x - radius < MAP_PADDING ||
    x + radius > map.width - MAP_PADDING ||
    y - radius < MAP_PADDING ||
    y + radius > map.height - MAP_PADDING
  ) {
    return false;
  }
  return !map.obstacles.some((obs) => circleIntersectsRect(x, y, radius, obs));
}
