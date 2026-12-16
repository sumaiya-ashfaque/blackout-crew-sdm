import { Client } from "@colyseus/sdk";

export function resolveServerEndpoint(
  loc: Pick<Location, "protocol" | "hostname" | "port" | "host">,
): string {
  const isSecure = loc.protocol === "https:";
  const wsProto = isSecure ? "wss" : "ws";
  // In local Vite dev mode (port 5173), connect WebSocket directly to local Colyseus server (port 3000)
  if (loc.port === "5173") {
    return `${wsProto}://${loc.hostname}:3000`;
  }
  return `${wsProto}://${loc.host}`;
}

export function resolveHttpOrigin(
  loc: Pick<Location, "protocol" | "hostname" | "port" | "origin">,
): string {
  if (loc.port === "5173") {
    return `${loc.protocol}//${loc.hostname}:3000`;
  }
  return loc.origin;
}

export function createColyseusClient(
  loc: Pick<Location, "protocol" | "hostname" | "port" | "host"> = window.location,
): Client {
  return new Client(resolveServerEndpoint(loc));
}
