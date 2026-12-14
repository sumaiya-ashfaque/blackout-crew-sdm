import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();

describe("Repository harness bootstrap invariants", () => {
  it("defines CLAUDE.md with all required sections and the QA -> Accepted human gate", () => {
    const claude = readFileSync(resolve(root, "CLAUDE.md"), "utf8");
    expect(claude).toMatch(/^#+\s.*(layout|structure)/im);
    expect(claude).toMatch(/^#+\s.*command/im);
    expect(claude).toMatch(/^#+\s.*workflow/im);
    expect(claude).toMatch(/^#+\s.*(definition of done|done)/im);
    expect(claude).toMatch(/^#+\s.*test/im);
    expect(claude).toMatch(/\bQA\b/);
    expect(claude).toMatch(/\bAccepted\b/);
  });

  it("points AGENTS.md to CLAUDE.md", () => {
    const agents = readFileSync(resolve(root, "AGENTS.md"), "utf8");
    expect(agents).toContain("CLAUDE.md");
  });

  it("exposes dev, test, and check scripts in package.json", () => {
    const pkg = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
    expect(pkg.scripts.dev).toBeTruthy();
    expect(pkg.scripts.test).toBeTruthy();
    expect(pkg.scripts.check).toBeTruthy();
  });
});
