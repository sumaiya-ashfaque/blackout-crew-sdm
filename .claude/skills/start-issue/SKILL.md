---
name: start-issue
description: Start work on a GitHub issue following Blackout Crew's issue-first workflow, branch naming, and GitHub Project status rules.
---

# Skill: Start Work on Issue `#N`

Use this workflow whenever starting a new task or GitHub issue.

## Prerequisites

- Read `CLAUDE.md` first.
- Never start writing code without an open GitHub issue containing at least one label and a `"Done when"` checklist (`- [ ] ...`).

## Steps

1. **Inspect the issue**

   ```bash
   gh issue view <N> --json number,title,labels,body,state
   ```

   Verify:
   - State is `OPEN`.
   - At least one label is attached (e.g., `feat`, `bug`, `harness`, `chore`).
   - The body contains a `"Done when"` checklist (`- [ ] ...`).
   - If the issue touches protected harness files (`.github/workflows/*`, `.githooks/*`, `.claude/settings.json`), verify it carries the `harness` label.

2. **Move Project status to `In progress`**
   - Update the issue's GitHub Project v2 `Status` field from `Ready to development` (or `Backlog`) to **`In progress`**.
   - Never set `Accepted` or `Done`.

3. **Sync `main` and create the issue branch**

   ```bash
   git fetch origin
   git checkout main
   git pull --ff-only origin main
   git checkout -b <type>/<N>-<short-kebab-description>
   ```
   - `<type>` must be one of: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`.
   - Example: `git checkout -b feat/14-flashlight-cone`.

4. **Confirm local hooks and baseline checks**

   ```bash
   npm run setup:hooks
   npm run check
   ```

   Confirm `npm run check` is green before editing code so failures introduced by your work are immediately obvious.

5. **Plan before editing**
   - Map each `"Done when"` checklist item to specific files and Vitest tests.
   - Keep the change strictly scoped to issue `#N`.
