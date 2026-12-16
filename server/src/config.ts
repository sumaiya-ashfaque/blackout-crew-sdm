export interface ServerConfig {
  port: number;
  host: string;
  nodeEnv: "development" | "production" | "test";
  allowedOrigins: string[];
}

export function loadServerConfig(
  env: Record<string, string | undefined> = process.env,
): ServerConfig {
  const rawPort = env.PORT ?? "3000";
  const port = Number(rawPort);
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error(`Invalid PORT value: "${rawPort}"`);
  }

  const host = env.HOST?.trim() || "0.0.0.0";
  const rawEnv = env.NODE_ENV ?? "development";
  const nodeEnv = rawEnv === "production" || rawEnv === "test" ? rawEnv : "development";

  const allowedOrigins = (env.ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  return { port, host, nodeEnv, allowedOrigins };
}
