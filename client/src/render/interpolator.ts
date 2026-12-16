export interface InterpolatedPose {
  x: number;
  y: number;
  aimAngle: number;
}

const SNAP_DISTANCE_SQ = 260 * 260;

export function lerpAngle(current: number, target: number, alpha: number): number {
  const delta = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + delta * alpha;
}

export class EntityInterpolator {
  private readonly poses = new Map<string, InterpolatedPose>();

  step(id: string, target: InterpolatedPose, dtSec: number, smoothingRate = 16): InterpolatedPose {
    const prev = this.poses.get(id);
    if (!prev) {
      const initial = { ...target };
      this.poses.set(id, initial);
      return initial;
    }

    const dx = target.x - prev.x;
    const dy = target.y - prev.y;
    if (dx * dx + dy * dy >= SNAP_DISTANCE_SQ) {
      const snapped = { ...target };
      this.poses.set(id, snapped);
      return snapped;
    }

    const alpha = 1 - Math.exp(-smoothingRate * Math.max(0, dtSec));
    const next: InterpolatedPose = {
      x: prev.x + dx * alpha,
      y: prev.y + dy * alpha,
      aimAngle: lerpAngle(prev.aimAngle, target.aimAngle, alpha),
    };
    this.poses.set(id, next);
    return next;
  }

  prune(activeIds: ReadonlySet<string>): void {
    for (const key of this.poses.keys()) {
      if (!activeIds.has(key)) {
        this.poses.delete(key);
      }
    }
  }

  clear(): void {
    this.poses.clear();
  }
}
