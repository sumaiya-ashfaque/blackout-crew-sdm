import {
  DOWNTOWN_DISTRICT,
  circleIntersectsRect,
  hasLineOfSight,
  type DistrictMap,
  type Vec2,
} from "@blackout-crew/shared";

const GRID_STEP = 50;

interface GridNode {
  gx: number;
  gy: number;
  x: number;
  y: number;
  g: number;
  f: number;
  parent: GridNode | null;
}

function keyOf(gx: number, gy: number): string {
  return `${gx},${gy}`;
}

function toGrid(v: Vec2, cols: number, rows: number): { gx: number; gy: number } {
  return {
    gx: Math.max(1, Math.min(cols - 2, Math.round(v.x / GRID_STEP))),
    gy: Math.max(1, Math.min(rows - 2, Math.round(v.y / GRID_STEP))),
  };
}

function isCellWalkable(gx: number, gy: number, clearance: number, map: DistrictMap): boolean {
  const x = gx * GRID_STEP;
  const y = gy * GRID_STEP;
  if (x < clearance || x > map.width - clearance || y < clearance || y > map.height - clearance) {
    return false;
  }
  return !map.obstacles.some((obs) => circleIntersectsRect(x, y, clearance, obs));
}

/**
 * Compute an obstacle-free waypoint path between `from` and `to` using 8-way A* over the district grid.
 */
export function findWaypointPath(
  from: Vec2,
  to: Vec2,
  clearance = 24,
  map: DistrictMap = DOWNTOWN_DISTRICT,
): Vec2[] {
  if (Math.hypot(to.x - from.x, to.y - from.y) <= 28) {
    return [to];
  }

  // Fast direct corridor check when sightline is clear of padded obstacles
  const paddedMap: DistrictMap = {
    ...map,
    obstacles: map.obstacles.map((o) => ({
      ...o,
      x: o.x - clearance,
      y: o.y - clearance,
      w: o.w + clearance * 2,
      h: o.h + clearance * 2,
    })),
  };
  if (hasLineOfSight(from, to, paddedMap)) {
    return [to];
  }

  const cols = Math.floor(map.width / GRID_STEP) + 1;
  const rows = Math.floor(map.height / GRID_STEP) + 1;
  const start = toGrid(from, cols, rows);
  const goal = toGrid(to, cols, rows);

  const open: GridNode[] = [
    {
      gx: start.gx,
      gy: start.gy,
      x: start.gx * GRID_STEP,
      y: start.gy * GRID_STEP,
      g: 0,
      f: Math.hypot(goal.gx - start.gx, goal.gy - start.gy),
      parent: null,
    },
  ];
  const bestG = new Map<string, number>([[keyOf(start.gx, start.gy), 0]]);
  const closed = new Set<string>();

  const dirs: Array<[number, number, number]> = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, Math.SQRT2],
    [1, -1, Math.SQRT2],
    [-1, 1, Math.SQRT2],
    [-1, -1, Math.SQRT2],
  ];

  let reached: GridNode | null = null;
  let closest: GridNode = open[0]!;
  let closestH = Number.POSITIVE_INFINITY;

  for (let steps = 0; steps < 600 && open.length > 0; steps++) {
    let bestIdx = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i]!.f < open[bestIdx]!.f) bestIdx = i;
    }
    const curr = open.splice(bestIdx, 1)[0]!;
    const ck = keyOf(curr.gx, curr.gy);
    if (closed.has(ck)) continue;
    closed.add(ck);

    const h = Math.hypot(goal.gx - curr.gx, goal.gy - curr.gy);
    if (h < closestH) {
      closestH = h;
      closest = curr;
    }
    if (curr.gx === goal.gx && curr.gy === goal.gy) {
      reached = curr;
      break;
    }

    for (const [dx, dy, cost] of dirs) {
      const nx = curr.gx + dx;
      const ny = curr.gy + dy;
      if (nx <= 0 || nx >= cols - 1 || ny <= 0 || ny >= rows - 1) continue;
      const nk = keyOf(nx, ny);
      if (closed.has(nk)) continue;
      if (!isCellWalkable(nx, ny, clearance, map)) continue;
      // Avoid diagonal corner clipping
      if (dx !== 0 && dy !== 0) {
        if (!isCellWalkable(curr.gx + dx, curr.gy, clearance, map)) continue;
        if (!isCellWalkable(curr.gx, curr.gy + dy, clearance, map)) continue;
      }
      const ng = curr.g + cost;
      if (ng < (bestG.get(nk) ?? Number.POSITIVE_INFINITY)) {
        bestG.set(nk, ng);
        open.push({
          gx: nx,
          gy: ny,
          x: nx * GRID_STEP,
          y: ny * GRID_STEP,
          g: ng,
          f: ng + Math.hypot(goal.gx - nx, goal.gy - ny),
          parent: curr,
        });
      }
    }
  }

  const endNode = reached ?? closest;
  const path: Vec2[] = [];
  let cursor: GridNode | null = endNode;
  while (cursor && cursor.parent) {
    path.push({ x: cursor.x, y: cursor.y });
    cursor = cursor.parent;
  }
  path.reverse();
  path.push(to);
  return path;
}

/**
 * Compute normalized movement direction vector toward the next obstacle-free waypoint.
 */
export function computeSteeringVector(
  from: Vec2,
  to: Vec2,
  map: DistrictMap = DOWNTOWN_DISTRICT,
): { moveX: number; moveY: number; distance: number } {
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  if (distance <= 6) {
    return { moveX: 0, moveY: 0, distance };
  }
  const path = findWaypointPath(from, to, 24, map);
  const next = path[0] ?? to;
  const dx = next.x - from.x;
  const dy = next.y - from.y;
  const mag = Math.hypot(dx, dy);
  if (mag <= 1e-6) {
    return { moveX: 0, moveY: 0, distance };
  }
  return { moveX: dx / mag, moveY: dy / mag, distance };
}
