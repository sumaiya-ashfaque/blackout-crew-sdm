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

assert.equal(
  shared.FLOODLIGHT_OVERDRIVE_RANGE_MULTIPLIER,
  1.35,
  "Expected FLOODLIGHT_OVERDRIVE_RANGE_MULTIPLIER === 1.35",
);
assert.equal(
  shared.FLOODLIGHT_OVERDRIVE_HALF_ANGLE_MULTIPLIER,
  0.75,
  "Expected FLOODLIGHT_OVERDRIVE_HALF_ANGLE_MULTIPLIER === 0.75",
);
assert.equal(shared.FLOODLIGHT_OVERDRIVE_MAX_SEC, 4, "Expected FLOODLIGHT_OVERDRIVE_MAX_SEC === 4");
assert.equal(
  typeof shared.computeOverdriveBeam,
  "function",
  "Expected computeOverdriveBeam to be exported from @blackout-crew/shared",
);
assert.equal(
  typeof shared.stepOverdriveTimer,
  "function",
  "Expected stepOverdriveTimer to be exported from @blackout-crew/shared",
);

const inactive = shared.computeOverdriveBeam(300, 0.4, 0);
assert.deepEqual(inactive, { range: 300, halfAngleRad: 0.4, active: false });

const nanFallback = shared.computeOverdriveBeam(300, 0.4, Number.NaN);
assert.deepEqual(nanFallback, { range: 300, halfAngleRad: 0.4, active: false });

const active = shared.computeOverdriveBeam(300, 0.4, 2.5);
assert.equal(active.active, true);
assert.ok(Math.abs(active.range - 405) < 1e-6, `Expected focused range 405, got ${active.range}`);
assert.ok(
  Math.abs(active.halfAngleRad - 0.3) < 1e-6,
  `Expected focused halfAngleRad 0.3, got ${active.halfAngleRad}`,
);

assert.equal(shared.stepOverdriveTimer(0, false, 0.05), 0);
assert.equal(shared.stepOverdriveTimer(0, true, 0.05), 4);
assert.ok(Math.abs(shared.stepOverdriveTimer(2, true, 0.5) - 1.5) < 1e-6);
assert.equal(shared.stepOverdriveTimer(0.2, false, 0.5), 0);

runNpm(["run", "check"]);

console.log("eval 04-floodlight-overdrive PASSED");
