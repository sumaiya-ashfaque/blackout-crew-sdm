# HARNESS.md — Blackout Crew Engineering Harness Report

This document describes the engineering harness governing AI-assisted and human development on **Blackout Crew**. It covers every harness component, the specific failure modes each prevents, defense-in-depth guardrail layers, blind agent evaluation outcomes with resulting refinements, and verified pull request and CI catches.

---

## 1. Harness Architecture

| Component                                                | Implementation                                                                                                                                                                                                                                                                           | Failure Mode Prevented                                                                                                                                                                            |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Agent Instructions (`CLAUDE.md`)**                     | Single source of truth at the repository root covering **Repository layout**, **Commands**, **Workflow**, **Definition of done**, **Testing**, the **`QA` → `Accepted` human review gate**, and the **Security check policy**.                                                           | Prevents agents from guessing file layouts, inventing ad-hoc commands, bypassing human review, or silencing failing checks.                                                                       |
| **Cross-Agent Entry Point (`AGENTS.md`)**                | Root guide directing non-Claude coding agents (Codex, Cursor, Copilot, Gemini, Antigravity) to `CLAUDE.md` and `.claude/skills/`.                                                                                                                                                        | Prevents workflow drift when multiple AI coding agents contribute to the repository.                                                                                                              |
| **One-Command Quality Gate (`package.json`)**            | Unified root scripts: `dev`, `test`, `check` (`format:check && lint && typecheck && test`), and `evals`.                                                                                                                                                                                 | Prevents partial verification where one test passes while formatting, lint, or TypeScript errors remain.                                                                                          |
| **Continuous Integration (`.github/workflows/ci.yml`)**  | Executes `npm ci` and `npm run check` on every pull request targeting `main` and every push to `main`.                                                                                                                                                                                   | Prevents unverified or machine-specific regressions from landing on `main`.                                                                                                                       |
| **Protected Default Branch (`Protect main` Ruleset)**    | GitHub Repository Ruleset on `main` blocking deletions and force-pushes, requiring pull requests, and requiring `Check`, `Dependency Audit`, `Secret Scan`, and `PR Guardrails` to pass.                                                                                                 | Prevents direct commits, force-pushes, and merging pull requests with failing quality or security checks.                                                                                         |
| **Issue & PR Templates (`.github/`)**                    | Structured YAML issue forms (`feature.yml`, `bug.yml`, `harness.yml`, `chore.yml`) with default labels and `"Done when"` checklists, plus `pull_request_template.md` (`Closes #N`, verification, security, and QA review checkboxes).                                                    | Prevents vague issues without acceptance criteria and pull requests lacking issue traceability or verification evidence.                                                                          |
| **Reusable Agent Skills (`.claude/skills/`)**            | Four concrete playbooks: `start-issue`, `open-pr`, `add-game-rule`, and `run-evals`.                                                                                                                                                                                                     | Prevents inconsistent multi-step execution such as malformed branch names, missing TDD coverage, or premature status transitions.                                                                 |
| **Automated Guardrails**                                 | Enforced across three layers: local `.githooks/` (`commit-msg`, `pre-commit`, `pre-push`), CI `.github/workflows/guardrails.yml` (`PR Guardrails` and `Human QA Gate`), and `.claude/settings.json` (`PreToolUse` hook via `scripts/claude-guard.mjs`).                                  | Mechanically blocks protocol violations rather than relying solely on prompt adherence—stopping direct `main` commits, `--no-verify`, unapproved harness edits, and unauthorized self-acceptance. |
| **Agent Evaluation Suite (`evals/`)**                    | Automated benchmark tasks (`01-commit-scope-allowlist`, `02-pr-branch-commit-alignment`, `03-claude-guard-secret-block`), each pairing a `task.md` specification with an executable `check.mjs` verifier invoked via `npm run evals`.                                                    | Detects regressions in instructions or tooling and objectively measures whether agents can complete scoped repository tasks end to end.                                                           |
| **Harness Report (`HARNESS.md`)**                        | Living architecture and incident log tracking component rationale, evaluation outcomes, refinements, and verified catches.                                                                                                                                                               | Ensures harness rules remain grounded in real observed failures rather than static boilerplate.                                                                                                   |
| **Security Scanning (`.github/workflows/security.yml`)** | Runs three independent scanners on every pull request and push to `main`: `npm audit --audit-level=high`, `gitleaks` full-history secret scanning, and `CodeQL` (`javascript-typescript`). `CLAUDE.md` requires fixing or explicitly justifying findings and forbids silencing scanners. | Prevents vulnerable dependencies, leaked credentials, and unsafe code patterns from entering `main`.                                                                                              |

---

## 2. Defense-in-Depth Enforcement

Prompt rules alone degrade across long sessions. Critical invariants are therefore enforced at four independent boundaries:

1. **Agent tool boundary (`.claude/settings.json` → `scripts/claude-guard.mjs`):** Inspects `Bash`, `Edit`, `Write`, and `MultiEdit` calls before execution, blocking `--no-verify`, direct pushes to `main`, `gh pr merge`, unauthorized `Accepted`/`Done` status edits, `qa-accepted` labeling, and unapproved edits to protected workflows and guardrail scripts.
2. **Local git boundary (`.githooks/`):** Configured automatically during `npm install` via `scripts/setup-hooks.mjs`. `pre-commit` blocks direct commits on `main`, `commit-msg` enforces Conventional Commits and `Refs #N` while warning if `Co-Authored-By:` is absent, and `pre-push` blocks pushes to `main` or malformed branch names.
3. **Pull-request CI boundary (`.github/workflows/guardrails.yml` & `security.yml`):** Server-side checks that cannot be bypassed locally—validating branch names (`<type>/<N>-<desc>`), commit hygiene, `Closes #N`, the `harness` label requirement on protected harness edits, dependency audits, secret scans, CodeQL SAST, and the human `QA` → `Accepted` gate.
4. **Repository protection boundary (`Protect main` Ruleset):** Prevents commits from reaching `main` outside a pull request with green CI, security, and guardrail checks.

### Human Review Gate (`QA` → `Accepted`)

- AI agents may move an issue at most to **`QA`** once implementation, tests, and automated checks are green.
- `scripts/check-qa-gate.mjs` verifies the linked issue's GitHub Project `Status` field via GraphQL when `PROJECT_TOKEN` is configured, falling back to the human-only `qa-accepted` label otherwise.
- Until a human reviewer validates the pull request and transitions the issue from `QA` → `Accepted`, the `Human QA Gate` job fails with explicit remediation instructions.

---

## 3. Agent Evaluation Suite & Results

### Baseline Integrity & Blind Agent Runs

Each evaluation task was first verified on unmodified `main` via `node scripts/run-evals.mjs --expect-fail` (**0/3 passed**, proving no check passes trivially). We then ran blind agent evaluations in isolated temporary git worktrees (`.eval-tmp/eval-01`, `.eval-tmp/eval-02`, `.eval-tmp/eval-03`), giving each agent only `CLAUDE.md` and `task.md` (with `check.mjs` withheld), and graded the outputs with `check.mjs`:

| Evaluation Task                 | Baseline (`main`)                                 | Blind Agent Run                                     | Friction Observed & Harness Refinement                                                                                                                                                                                                                                                                                                                          |
| ------------------------------- | ------------------------------------------------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `01-commit-scope-allowlist`     | `FAIL` (`ALLOWED_COMMIT_SCOPES` missing)          | **PASS** (`check.mjs` exit `0`, 18/18 Vitest tests) | Agent flagged tension between `task.md` ("follow `CLAUDE.md` strictly") and `CLAUDE.md`'s issue-first/protected-file rules during isolated eval runs. Refined `CLAUDE.md` in [#16](https://github.com/sumaiya-ashfaque/blackout-crew-sdm/issues/16) / [PR](https://github.com/sumaiya-ashfaque/blackout-crew-sdm/pull/17) to document isolated evaluation mode. |
| `02-pr-branch-commit-alignment` | `FAIL` (`scripts/check-pr-alignment.mjs` missing) | **PASS** (`check.mjs` exit `0`, 20/20 Vitest tests) | Agent noticed `CLAUDE.md` described `scripts/check-*.mjs` as protected while `check-pr-guardrails.mjs` hardcoded individual script names. Generalized `PROTECTED_HARNESS_PATTERNS` to `/^scripts\/(check-.+\|claude-guard)\.mjs$/i` in [#16](https://github.com/sumaiya-ashfaque/blackout-crew-sdm/issues/16).                                                  |
| `03-claude-guard-secret-block`  | `FAIL` (secret patterns not blocked)              | **PASS** (`check.mjs` exit `0`, 20/20 Vitest tests) | Agent noticed `scripts/claude-guard.mjs` only guarded `security.yml`, `.githooks/`, and `.claude/settings.json`, leaving `ci.yml`, `guardrails.yml`, and `scripts/check-*.mjs` unguarded at the agent tool boundary. Expanded `PROTECTED_EDIT_PATHS` and unit tests in [#16](https://github.com/sumaiya-ashfaque/blackout-crew-sdm/issues/16).                  |

Additional gameplay-specific evaluation tasks will be added alongside `shared/`, `server/`, and `client/` during game implementation.

---

## 4. Incidents Caught by the Harness

### 1. Protected Harness Edits Without `harness` Label Caught by `PR Guardrails`

- **Pull Request:** https://github.com/sumaiya-ashfaque/blackout-crew-sdm/pull/13
- **Failed CI Run:** https://github.com/sumaiya-ashfaque/blackout-crew-sdm/actions/runs/49438941246
- **What happened:** When PR #13 introduced `.github/workflows/guardrails.yml` and `scripts/check-pr-guardrails.mjs` without the `harness` PR label, `PR Guardrails` failed immediately with `Protected harness files modified without the "harness" PR label`. Applying the `harness` label re-triggered the check on `labeled` and turned CI green ([run #49439312659](https://github.com/sumaiya-ashfaque/blackout-crew-sdm/actions/runs/49439312659)).

### 2. Unaccepted Pull Request Blocked by `Human QA Gate`

- **Pull Request:** https://github.com/sumaiya-ashfaque/blackout-crew-sdm/pull/15
- **Failed CI Run:** https://github.com/sumaiya-ashfaque/blackout-crew-sdm/actions/runs/49441485464
- **What happened:** After PR #15 passed `Check`, `Dependency Audit`, `Secret Scan`, `CodeQL`, and `PR Guardrails`, `Human QA Gate` exited `1` with `[Human QA Gate BLOCKED] Issue #4 is awaiting human QA acceptance`, confirming that an agent-submitted PR in `QA` is blocked from merging until a human reviewer verifies the work and moves the issue to `Accepted`.

### 3. Critical Transitive Vulnerability Caught During Setup (`npm audit`)

- **What happened:** During initial workspace bootstrap, `npm audit --audit-level=high` flagged two critical prototype-pollution RCE advisories in `tinypool <= 2.1.1` (`GHSA-5gmw-xhrv-c9v3`, `GHSA-85c8-ppgw-ccpr`) pulled in by `vitest@3.x`, plus a moderate `@vitest/mocker` advisory. Following the `CLAUDE.md` security policy, we upgraded `vitest` to `^5.x` and aligned `typescript` to `^5.9.3` for `typescript-eslint` compatibility until `npm audit --audit-level=high` reported zero vulnerabilities.
