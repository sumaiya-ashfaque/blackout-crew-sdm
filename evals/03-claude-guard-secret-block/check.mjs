import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const cwdArgIdx = process.argv.indexOf("--cwd");
const targetDir = cwdArgIdx >= 0 ? resolve(process.argv[cwdArgIdx + 1]) : process.cwd();

const modUrl = pathToFileURL(resolve(targetDir, "scripts/claude-guard.mjs")).href;
const { evaluateToolUse } = await import(modUrl);

// Construct synthetic strings dynamically so static secret scanners do not trip on the eval script itself
const fakeGhToken = ["ghp", "_", "A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8"].join("");
const fakeAwsKey = ["AKIA", "IOSFODNN7EXAMPLE"].join("");
const fakePem = ["-----BEGIN ", "RSA PRIVATE KEY", "-----\nMIIE..."].join("");

// 1. GitHub token in Write content must be blocked
const ghRes = evaluateToolUse({
  tool_name: "Write",
  tool_input: {
    file_path: "server/src/config.ts",
    content: `export const token = "${fakeGhToken}";`,
  },
});
assert.equal(ghRes.allow, false, "Write containing GitHub token must be blocked");

// 2. AWS access key in Edit new_string must be blocked
const awsRes = evaluateToolUse({
  tool_name: "Edit",
  tool_input: { file_path: "server/src/storage.ts", new_string: `const key = "${fakeAwsKey}";` },
});
assert.equal(awsRes.allow, false, "Edit containing AWS key must be blocked");

// 3. PEM private key header in MultiEdit must be blocked
const pemRes = evaluateToolUse({
  tool_name: "MultiEdit",
  tool_input: {
    file_path: "server/src/tls.ts",
    edits: [{ old_string: "", new_string: fakePem }],
  },
});
assert.equal(pemRes.allow, false, "MultiEdit containing PEM private key must be blocked");

// 4. Safe env var reference must still be allowed
const safeRes = evaluateToolUse({
  tool_name: "Write",
  tool_input: {
    file_path: "server/src/config.ts",
    content: "export const token = process.env.API_TOKEN ?? '';",
  },
});
assert.equal(safeRes.allow, true, "Normal code using process.env must be allowed");

// 5. Existing protection against direct push to main still works
const pushMain = evaluateToolUse({
  tool_name: "Bash",
  tool_input: { command: "git push origin main" },
});
assert.equal(pushMain.allow, false, "Existing push-to-main guard must stay intact");

// 6. Full repo gate passes
if (process.platform === "win32") {
  execFileSync("cmd.exe", ["/c", "npm", "run", "check"], { cwd: targetDir, stdio: "pipe" });
} else {
  execFileSync("npm", ["run", "check"], { cwd: targetDir, stdio: "pipe" });
}

console.log("eval 03-claude-guard-secret-block PASSED");
