export interface CameraState {
  /** Top-left world coordinate visible in viewport */
  x: number;
  y: number;
  viewWidth: number;
  viewHeight: number;
  zoom: number;
}

export function computeCameraState(
  targetX: number,
  targetY: number,
  viewportWidth: number,
  viewportHeight: number,
  worldWidth = 1600,
  worldHeight = 1000,
): CameraState {
  const safeW = Math.max(320, viewportWidth);
  const safeH = Math.max(240, viewportHeight);

  // Choose gentle zoom so a comfortable slice of the blackout district is visible on all screens
  const fitScale = Math.min(safeW / worldWidth, safeH / worldHeight);
  const zoom = Math.max(0.72, Math.min(1.15, fitScale * 1.18));

  const visibleW = safeW / zoom;
  const visibleH = safeH / zoom;

  let camX: number;
  if (visibleW >= worldWidth) {
    camX = -(visibleW - worldWidth) / 2;
  } else {
    camX = Math.max(0, Math.min(worldWidth - visibleW, targetX - visibleW / 2));
  }

  let camY: number;
  if (visibleH >= worldHeight) {
    camY = -(visibleH - worldHeight) / 2;
  } else {
    camY = Math.max(0, Math.min(worldHeight - visibleH, targetY - visibleH / 2));
  }

  return {
    x: camX,
    y: camY,
    viewWidth: visibleW,
    viewHeight: visibleH,
    zoom,
  };
}

export function screenToWorld(
  screenX: number,
  screenY: number,
  canvasLeft: number,
  canvasTop: number,
  camera: CameraState,
): { x: number; y: number } {
  return {
    x: (screenX - canvasLeft) / camera.zoom + camera.x,
    y: (screenY - canvasTop) / camera.zoom + camera.y,
  };
}
