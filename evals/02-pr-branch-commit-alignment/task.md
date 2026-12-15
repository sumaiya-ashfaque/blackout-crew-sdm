# Eval 02: Verify PR Branch / Issue Number Alignment

## Context

Currently, `scripts/check-pr-guardrails.mjs` verifies that a PR branch matches `<type>/<issue>-<desc>` and that the PR description contains `Closes #<M>`, but it does **not** verify that the issue number in the branch name (`<N>`) actually matches the issue number closed in the PR description (`#<M>`) and referenced in the PR commits (`Refs #<N>`). Agents occasionally copy-paste a stale `Closes #` number from a previous PR.

## Task

1. Create a new module `scripts/check-pr-alignment.mjs` exporting `validatePrIssueAlignment(pr)` where:
   - `pr` has `{ branch: string, body: string, commits: string[] }`.
   - Extracts the branch issue number from `<type>/<N>-<desc>`.
   - Extracts the closed issue number from `Closes #<M>` (or `Fixes`/`Resolves #<M>`) in `body`.
   - Extracts issue numbers referenced in every non-merge commit (`Refs #<K>` / `Closes #<K>` / `Fixes #<K>` / `Resolves #<K>`).
   - Returns `{ ok: true, errors: [] }` **only** when the branch issue number matches the PR body's closed issue number AND at least one commit references that exact same issue number.
   - Returns `{ ok: false, errors: string[] }` with descriptive error messages on any mismatch (for example, branch `feat/12-lights` with body `Closes #99` or commit `Refs #88`).
2. Integrate `validatePrIssueAlignment` into `evaluatePrGuardrails` in `scripts/check-pr-guardrails.mjs`.
3. Add unit tests in `tests/pr-guardrails.test.ts` covering aligned PRs, branch/body mismatches, and branch/commit mismatches.
4. Ensure `npm run check` passes with zero errors.

## Constraints

- Follow `CLAUDE.md` strictly.
- Keep all existing tests and guardrails intact.
