import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const cwdArgIdx = process.argv.indexOf("--cwd");
const targetDir = cwdArgIdx >= 0 ? resolve(process.argv[cwdArgIdx + 1]) : process.cwd();

function runNpm(args) {
  if (process.platform === "win32") {
    execFileSync("cmd.exe", ["/c", "npm", ...args], { cwd: targetDir, stdio: "pipe" });
  } else {
    execFileSync("npm", args, { cwd: targetDir, stdio: "pipe" });
  }
}

runNpm(["run", "build:shared"]);

const sharedUrl = pathToFileURL(resolve(targetDir, "shared/dist/index.js")).href;
const shared = await import(sharedUrl);

assert.equal(shared.SURGE_SHIELD_MIN_RESTORED, 3, "Expected SURGE_SHIELD_MIN_RESTORED === 3");
assert.equal(
  shared.SURGE_SHIELD_DAMPENING_FACTOR,
  0.7,
  "Expected SURGE_SHIELD_DAMPENING_FACTOR === 0.7",
);
assert.equal(
  typeof shared.hasSurgeShield,
  "function",
  "Expected hasSurgeShield to be exported from @blackout-crew/shared",
);
assert.equal(
  typeof shared.computeShieldedBatteryDrainPerSec,
  "function",
  "Expected computeShieldedBatteryDrainPerSec to be exported from @blackout-crew/shared",
);

assert.equal(shared.hasSurgeShield(0), false);
assert.equal(shared.hasSurgeShield(2), false);
assert.equal(shared.hasSurgeShield(3), true);
assert.equal(shared.hasSurgeShield(5), true);
assert.equal(shared.hasSurgeShield(Number.NaN), false);

const unshieldedSurge = shared.computeBatteryDrainPerSec(2, true);
const calmDrain = shared.computeBatteryDrainPerSec(2, false);

// Below 3 restored: surge drain is NOT dampened
assert.ok(
  Math.abs(shared.computeShieldedBatteryDrainPerSec(2, 2, true) - unshieldedSurge) < 1e-6,
  "Expected no dampening when restored < 3",
);

// Outside surge: even with >= 3 restored, normal calm drain is unchanged
assert.ok(
  Math.abs(shared.computeShieldedBatteryDrainPerSec(2, 3, false) - calmDrain) < 1e-6,
  "Expected calm drain unchanged when surge is inactive",
);

// During surge with >= 3 restored: drain is multiplied by 0.7
const shieldedSurge = shared.computeShieldedBatteryDrainPerSec(2, 3, true);
assert.ok(
  Math.abs(shieldedSurge - unshieldedSurge * 0.7) < 1e-6,
  `Expected shielded surge drain ${unshieldedSurge * 0.7}, got ${shieldedSurge}`,
);

runNpm(["run", "check"]);

console.log("eval 05-substation-surge-shield PASSED");
