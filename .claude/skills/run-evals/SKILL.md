---
name: run-evals
description: Run the agent evaluation benchmark in evals/, diagnose failures, and feed concrete improvements back into the harness.
---

# Skill: Run Agent Evals and Improve the Harness

Use this workflow to verify the `evals/` suite or benchmark how well the harness guides an agent on realistic repository tasks.

## Baseline integrity rule

Every eval in `evals/<task-name>/` has a `task.md` prompt and a `check.mjs` verification script.

- On an **unmodified `main` branch**, `check.mjs` **MUST FAIL** (exit non-zero). An eval that passes before any work is done is broken and must be fixed.
- After an agent completes `task.md` in an isolated git worktree, `check.mjs` **MUST PASS** (exit `0`) only if the implementation truly satisfies all requirements and passes `npm run check`.

## Steps

1. **Verify baseline fails on `main`**

   ```bash
   npm run evals
   ```

   Confirm every unsolved task reports `FAIL` against the clean baseline.

2. **Run a task in an isolated git worktree**

   ```bash
   git worktree add .eval-tmp/<task-name> HEAD
   ```

   Hand the contents of `evals/<task-name>/task.md` (and `CLAUDE.md`) to an agent working inside `.eval-tmp/<task-name>`.

3. **Grade the result automatically**

   ```bash
   node evals/<task-name>/check.mjs --cwd .eval-tmp/<task-name>
   ```

   Record pass/fail, failure output, and whether the agent violated any harness rule.

4. **Clean up the temporary worktree**

   ```bash
   git worktree remove --force .eval-tmp/<task-name>
   ```

5. **Close the feedback loop in `HARNESS.md`**
   - If an agent failed a task because instructions, commands, or guardrails were unclear, fix the harness (`CLAUDE.md`, skills, scripts, or templates) in a `harness` PR.
   - Document the run outcome (pass/fail per task and what changed after failures) in `HARNESS.md`.
