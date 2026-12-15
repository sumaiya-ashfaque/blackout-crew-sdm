# Eval 01: Enforce Commit Scope Allowlist

## Context

`scripts/check-commit-msg.mjs` currently accepts any arbitrary scope inside Conventional Commits (for example, `feat(banana): add light`). To keep commit history consistent across the Blackout Crew repository, optional commit scopes must be restricted to the repository's real areas.

## Task

1. Update `scripts/check-commit-msg.mjs` so that:
   - Commits **without** a scope (e.g. `feat: add fuse pickup`) continue to pass as before.
   - Commits **with** a scope (`<type>(<scope>): <summary>`) are accepted **only** if `<scope>` is one of the allowed scopes:
     `harness`, `game`, `shared`, `server`, `client`, `bots`, `ci`, `docs`, `evals`, `deps`.
   - Any other scope (e.g. `feat(banana): ...` or `fix(unknown): ...`) fails validation with a clear error message listing the allowed scopes.
   - Export `ALLOWED_COMMIT_SCOPES` (array or `Set` of strings) from `scripts/check-commit-msg.mjs`.
2. Add unit tests in `tests/git-hooks.test.ts` covering valid scopes, invalid scopes, and unscoped commits.
3. Ensure `npm run check` passes with zero errors.

## Constraints

- Follow `CLAUDE.md` strictly.
- Do not weaken or disable any existing validation checks or tests.
