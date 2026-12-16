export interface ShutdownTarget {
  gracefullyShutdown(exit?: boolean): Promise<unknown>;
}

export function createGracefulShutdownHandler(
  target: ShutdownTarget,
  onDone: (code: number) => void = (code) => process.exit(code),
): (signal: string) => Promise<void> {
  let shuttingDown = false;

  return async (_signal: string): Promise<void> => {
    if (shuttingDown) return;
    shuttingDown = true;
    try {
      await target.gracefullyShutdown(false);
      onDone(0);
    } catch {
      onDone(1);
    }
  };
}
