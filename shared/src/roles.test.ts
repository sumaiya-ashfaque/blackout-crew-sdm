import { describe, expect, it } from "vitest";
import { ROLE_SPECS, getRoleSpec, pickComplementaryRole } from "./roles.js";

describe("Blackout Crew asymmetric role specs", () => {
  it("gives Floodlight the longest shadow-freezing beam and Electrician the fastest repair rate", () => {
    const fl = getRoleSpec("floodlight");
    const el = getRoleSpec("electrician");
    const rl = getRoleSpec("relay");

    expect(fl.beamFreezesShadows).toBe(true);
    expect(fl.beamRange).toBeGreaterThan(rl.beamRange);
    expect(rl.beamRange).toBeGreaterThan(el.beamRange);

    expect(el.beamFreezesShadows).toBe(false);
    expect(el.repairRatePerSec).toBeGreaterThan(rl.repairRatePerSec);
    expect(rl.repairRatePerSec).toBeGreaterThan(fl.repairRatePerSec);

    expect(rl.assistAuraBonusPerSec).toBeGreaterThan(0);
    expect(rl.breakerSyncFactor).toBeGreaterThan(1);
    expect(Object.keys(ROLE_SPECS)).toHaveLength(3);
  });

  it("picks complementary roles to ensure Floodlight + Electrician coverage first", () => {
    expect(pickComplementaryRole([])).toBe("floodlight");
    expect(pickComplementaryRole(["floodlight"])).toBe("electrician");
    expect(pickComplementaryRole(["electrician"])).toBe("floodlight");
    expect(pickComplementaryRole(["floodlight", "electrician"])).toBe("relay");
    expect(pickComplementaryRole(["floodlight", "electrician", "relay"])).toBe("electrician");
  });
});
