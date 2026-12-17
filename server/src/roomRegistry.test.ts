import { describe, expect, it } from "vitest";
import { RoomCodeRegistry } from "./roomRegistry.js";

describe("RoomCodeRegistry", () => {
  it("allocates unique room codes, resolves normalized lookups, and cleans up on unregister", () => {
    const registry = new RoomCodeRegistry();
    const codeA = registry.register("room-a");
    const codeB = registry.register("room-b");

    expect(codeA).toHaveLength(6);
    expect(codeB).toHaveLength(6);
    expect(codeA).not.toBe(codeB);
    expect(registry.size()).toBe(2);

    expect(registry.lookup(`  ${codeA.toLowerCase()} `)).toBe("room-a");
    expect(registry.codeForRoom("room-b")).toBe(codeB);
    expect(registry.lookup("BAD")).toBeNull();

    // Idempotent register returns same code
    expect(registry.register("room-a")).toBe(codeA);

    registry.unregister("room-a");
    expect(registry.lookup(codeA)).toBeNull();
    expect(registry.size()).toBe(1);
  });
});
