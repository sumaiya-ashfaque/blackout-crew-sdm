---
name: open-pr
description: Verify all checks, open a compliant pull request into main, and hand the linked issue over to the human QA gate.
---

# Skill: Open a Pull Request and Hand Off to QA

Use this workflow after completing implementation and tests for issue `#N`.

## Hard rules

- **Never** push directly to `main`.
- **Never** skip hooks with `--no-verify`.
- **Never** move an issue to `Accepted` or `Done`, and **never** merge an unaccepted PR. Agents may move an issue **at most to `QA`**.

## Steps

1. **Verify formatting, linting, types, tests, and audit**

   ```bash
   npm run check
   npm audit --audit-level=high
   ```

   If any check fails, fix the root cause (never silence or disable a check).

2. **Verify branch name and commit hygiene**
   - Branch matches `^(feat|fix|docs|style|refactor|perf|test|build|ci|chore)/\d+-[\w.-]+$`.
   - Every commit on the branch has:
     - Conventional Commits subject line (`<type>: <summary>`).
     - `Refs #<N>` on its own line in the body.
     - `Co-Authored-By:` trailer for AI-authored commits.

   ```bash
   git log main..HEAD --stat
   ```

3. **Push branch and create PR using the repository template**

   ```bash
   git push -u origin HEAD
   gh pr create --base main --title "<type>: <concise summary>" --body-file - <<'EOF'
   ## Linked issue

   Closes #<N>

   ## Summary

   - <What changed and why>

   ## Changes

   - <Key files changed>

   ## Verification

   - [x] `npm run check` passed locally (`format:check`, `lint`, `typecheck`, `test`)
   - [x] New/updated automated tests cover the change
   - [x] All commits follow Conventional Commits with `Refs #<N>` and `Co-Authored-By:`

   ## Security & guardrails check

   - [x] No secrets, tokens, or `.env` values committed
   - [x] No security check or guardrail weakened or silenced (see `CLAUDE.md`)

   ## Human QA gate

   - [x] Agent moved the linked issue to **`QA`** on the GitHub Project board (agents must **not** set `Accepted` or `Done`)
   - [ ] Human reviewer verified the result and moved the issue from **`QA` → `Accepted`** before merge
   EOF
   ```

4. **Monitor CI & Security workflows**

   ```bash
   gh pr checks --watch
   ```

   Confirm `Check`, `Dependency Audit`, `Secret Scan`, `CodeQL`, and `PR Guardrails` are green. (The `Human QA Gate` check will intentionally remain waiting until the human reviewer moves issue `#N` to `Accepted`.)

5. **Hand off to human QA**
   - Move issue `#N` on the GitHub Project board from `In progress` → **`QA`**.
   - Stop here and report the PR URL and verification summary to the human reviewer.
