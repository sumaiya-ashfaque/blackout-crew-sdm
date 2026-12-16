import type { PingKind, PlayerInput } from "@blackout-crew/shared";

export interface RawKeyboardState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  interact: boolean;
}

export function keysToMovementAxes(keys: RawKeyboardState): { moveX: number; moveY: number } {
  const rawX = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  const rawY = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
  const mag = Math.hypot(rawX, rawY);
  if (mag <= 1) return { moveX: rawX, moveY: rawY };
  return { moveX: rawX / mag, moveY: rawY / mag };
}

export function computeAimAngle(
  originX: number,
  originY: number,
  targetX: number,
  targetY: number,
): number {
  return Math.atan2(targetY - originY, targetX - originX);
}

export class InputController {
  private readonly pressed = new Set<string>();
  private mouseWorldX = 0;
  private mouseWorldY = 0;
  private mouseScreenX = 0;
  private mouseScreenY = 0;
  private hasMousePos = false;
  private queuedPing: PingKind | null = null;
  private attached = false;

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    const code = e.code;
    if (
      code === "KeyW" ||
      code === "KeyA" ||
      code === "KeyS" ||
      code === "KeyD" ||
      code === "ArrowUp" ||
      code === "ArrowDown" ||
      code === "ArrowLeft" ||
      code === "ArrowRight" ||
      code === "KeyE" ||
      code === "Space"
    ) {
      e.preventDefault();
      this.pressed.add(code);
    } else if (code === "KeyQ") {
      e.preventDefault();
      this.queuedPing = "need_light";
    }
  };

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    this.pressed.delete(e.code);
  };

  private readonly onBlur = (): void => {
    this.pressed.clear();
  };

  private readonly onMouseMove = (e: MouseEvent): void => {
    this.mouseScreenX = e.clientX;
    this.mouseScreenY = e.clientY;
    this.hasMousePos = true;
  };

  private readonly onContextMenu = (e: MouseEvent): void => {
    if ((e.target as HTMLElement | null)?.tagName === "CANVAS") {
      e.preventDefault();
      this.queuedPing = "need_light";
    }
  };

  attach(win: Window = window): void {
    if (this.attached) return;
    this.attached = true;
    win.addEventListener("keydown", this.onKeyDown);
    win.addEventListener("keyup", this.onKeyUp);
    win.addEventListener("blur", this.onBlur);
    win.addEventListener("mousemove", this.onMouseMove);
    win.addEventListener("contextmenu", this.onContextMenu);
  }

  detach(win: Window = window): void {
    if (!this.attached) return;
    this.attached = false;
    win.removeEventListener("keydown", this.onKeyDown);
    win.removeEventListener("keyup", this.onKeyUp);
    win.removeEventListener("blur", this.onBlur);
    win.removeEventListener("mousemove", this.onMouseMove);
    win.removeEventListener("contextmenu", this.onContextMenu);
    this.pressed.clear();
  }

  triggerPing(kind: PingKind = "need_light"): void {
    this.queuedPing = kind;
  }

  getMouseScreenPosition(): { x: number; y: number; valid: boolean } {
    return { x: this.mouseScreenX, y: this.mouseScreenY, valid: this.hasMousePos };
  }

  updateMouseWorld(wx: number, wy: number): void {
    this.mouseWorldX = wx;
    this.mouseWorldY = wy;
  }

  sampleInput(playerX: number, playerY: number, fallbackAim = 0): PlayerInput {
    const keys: RawKeyboardState = {
      up: this.pressed.has("KeyW") || this.pressed.has("ArrowUp"),
      down: this.pressed.has("KeyS") || this.pressed.has("ArrowDown"),
      left: this.pressed.has("KeyA") || this.pressed.has("ArrowLeft"),
      right: this.pressed.has("KeyD") || this.pressed.has("ArrowRight"),
      interact: this.pressed.has("KeyE") || this.pressed.has("Space"),
    };
    const { moveX, moveY } = keysToMovementAxes(keys);
    const aimAngle = this.hasMousePos
      ? computeAimAngle(playerX, playerY, this.mouseWorldX, this.mouseWorldY)
      : moveX !== 0 || moveY !== 0
        ? Math.atan2(moveY, moveX)
        : fallbackAim;
    const ping = this.queuedPing;
    this.queuedPing = null;
    return {
      moveX,
      moveY,
      aimAngle,
      interact: keys.interact,
      ping,
    };
  }
}
