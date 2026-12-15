# Eval 03: Block Secret Leaks in Agent PreToolUse Hook

## Context

`scripts/claude-guard.mjs` protects against `--no-verify`, direct pushes to `main`, unauthorized `Accepted`/`Done` edits, and protected harness file edits. However, it does not yet prevent an agent from accidentally writing hardcoded credentials or private keys to disk before `gitleaks` catches them in CI.

## Task

1. Update `scripts/claude-guard.mjs` so that `evaluateToolUse(payload, opts)` inspects the text content written by `Write`, `Edit`, and `MultiEdit` tools (fields `content`, `new_string`, or `edits[].new_string`) and denies the tool call (`{ allow: false, reason }`) if high-confidence secret patterns appear:
   - GitHub Personal Access Tokens (`ghp_` followed by 20+ alphanumeric chars, or `github_pat_` followed by 20+ word chars)
   - AWS Access Key IDs (`AKIA` followed by 16 uppercase alphanumeric chars)
   - PEM Private Key headers (`-----BEGIN [A-Z ]*PRIVATE KEY-----`)
2. Clean normal code writes (including code mentioning environment variables like `process.env.API_KEY`) must still be allowed.
3. Add unit tests in `tests/claude-guard.test.ts` verifying that all three secret patterns are blocked while safe code writes are allowed.
4. Ensure `npm run check` passes with zero errors (and remember: do not embed real secrets; build synthetic test tokens dynamically in tests if needed so `gitleaks` stays clean).

## Constraints

- Follow `CLAUDE.md` strictly.
- Keep all existing `claude-guard.mjs` protections working.
