# CLAUDE.md — Blackout Crew Engineering Harness

This file is the **single source of truth** for AI coding agents and human contributors working on **Blackout Crew** (a 2–4 player real-time cooperative browser game built with TypeScript, Vite, and Colyseus).

Follow every rule here strictly. Do not invent ad-hoc workflows or bypass checks.

## Repository layout

```text
.
├── CLAUDE.md                        # Single source of truth for agents & humans (this file)
├── AGENTS.md                        # Entry point for non-Claude agents pointing to CLAUDE.md
├── HARNESS.md                       # Harness architecture report, eval results, and real CI/PR catches
├── README.md                        # Game overview, How to play, controls, bots, and live link
├── package.json                     # Root workspace scripts: dev, test, check, lint, typecheck, evals
├── tsconfig.json                    # Strict TypeScript configuration
├── eslint.config.mjs                # ESLint 9 flat configuration
├── vitest.config.ts                 # Vitest unit test runner configuration
├── .prettierrc.json                 # Prettier formatting rules
├── .claude/
│   ├── settings.json                # Claude Code agent hooks (PreToolUse guardrails)
│   └── skills/
│       ├── start-issue/SKILL.md     # Workflow: start work on GitHub issue #N
│       ├── open-pr/SKILL.md         # Workflow: verify, open PR, move issue to QA
│       ├── add-game-rule/SKILL.md   # Workflow: TDD a Blackout Crew rule + bot support
│       └── run-evals/SKILL.md       # Workflow: execute evals/ and refine harness
├── .githooks/
│   ├── commit-msg                   # Enforces Conventional Commits + Refs #N
│   ├── pre-commit                   # Blocks direct commits to main & checks staged files
│   └── pre-push                     # Blocks direct pushes to main & validates branch naming
├── .github/
│   ├── ISSUE_TEMPLATE/              # YAML issue forms (feature, bug, harness, chore)
│   ├── pull_request_template.md     # Standard PR template with Closes #N & QA checklist
│   └── workflows/
│       ├── ci.yml                   # Runs `npm run check` on every PR and push to main
│       ├── security.yml             # Runs npm audit, gitleaks secret scan, and CodeQL on every PR
│       └── guardrails.yml           # Validates branch name, commit format, Closes #N, protected files, QA gate
├── scripts/
│   ├── dev.mjs                      # Unified dev launcher for server + client
│   ├── setup-hooks.mjs              # Activates `.githooks/` on `npm install`
│   ├── check-commit-msg.mjs         # Commit message validator (Conventional Commits + Refs #N)
│   ├── check-pre-commit.mjs         # Pre-commit guardrail (no direct commits to main)
│   ├── check-pre-push.mjs           # Pre-push guardrail (branch name + no direct push to main)
│   ├── check-pr-guardrails.mjs      # CI validator for PR branch, commits, Closes #N, protected files
│   ├── check-qa-gate.mjs            # CI validator enforcing the human QA -> Accepted gate
│   ├── claude-guard.mjs             # Agent PreToolUse hook blocking unsafe actions
│   └── run-evals.mjs                # Runs all `evals/*/check.mjs` scripts and summarizes results
├── evals/                           # Agent evaluation tasks (each has `task.md` + `check.mjs`)
├── tests/                           # Harness and cross-cutting automated Vitest suites
├── shared/                          # (Game phase) Pure deterministic rules, state types, constants
├── server/                          # (Game phase) Authoritative Colyseus server, `/health`, `bots/`
└── client/                          # (Game phase) Vite + Canvas browser UI, lighting, lobby, reconnect
```

### Architecture invariants (for game implementation)

- **Server-authoritative state:** `server/` owns all authoritative game state. Clients in `client/` send input intents only.
- **Pure rules in `shared/`:** Scoring, substation wiring, flashlight battery/cone, shadow AI, dual-breaker synchronization, and win/lose checks live in pure TypeScript modules inside `shared/` with zero DOM or network dependencies.
- **Bots obey human rules:** Bot controllers live under `server/src/bots/` and submit the exact same input messages through the same server command handler as human players. Bots must never mutate room state directly.
- **Health endpoint:** The server exposes `GET /health` returning HTTP `200` with JSON status.

## Commands

Run all commands from the repository root:

| Command                        | Purpose                                                                   |
| ------------------------------ | ------------------------------------------------------------------------- |
| `npm run setup:hooks`          | Configure git to use `.githooks/` (`git config core.hooksPath .githooks`) |
| `npm run dev`                  | Start the local development servers (server + client once scaffolded)     |
| `npm run test`                 | Run all Vitest unit tests (`vitest run`)                                  |
| `npm run test:watch`           | Run Vitest in watch mode while developing                                 |
| `npm run lint`                 | Run ESLint across the repository                                          |
| `npm run format`               | Auto-format files with Prettier                                           |
| `npm run format:check`         | Check Prettier formatting without modifying files                         |
| `npm run typecheck`            | Run TypeScript strict type checking (`tsc --noEmit`)                      |
| `npm run check`                | **One-command full gate:** `format:check` + `lint` + `typecheck` + `test` |
| `npm run evals`                | Run every `evals/*/check.mjs` task evaluator and print pass/fail summary  |
| `npm audit --audit-level=high` | Run local dependency vulnerability audit                                  |

## Workflow

Every change follows the **issue-first, PR-only** workflow:

1. **Issue first:** Never start coding without an open GitHub issue containing at least one label and a `"Done when"` checklist (`- [ ] ...`).
2. **GitHub Project board:** Every issue belongs to the repository's linked GitHub Project with these exact six `Status` values:
   - `Backlog`
   - `Ready to development`
   - `In progress`
   - `QA`
   - `Accepted`
   - `Done`
3. **One branch per issue:** Create a branch off up-to-date `main` named `<type>/<issue-number>-<short-description>` (regex: `^(feat|fix|docs|style|refactor|perf|test|build|ci|chore)/\d+-[\w.-]+$`), e.g. `feat/12-substation-wiring`.
4. **Conventional Commits + issue refs + AI attribution:**
   - Subject line must follow Conventional Commits: `<type>(optional-scope): <imperative summary>` (e.g. `feat: add dual-breaker sync timer`).
   - Commit body must include `Refs #<N>` on its own line (or `Closes #<N>`).
   - Keep the `Co-Authored-By:` trailer for AI-authored commits.
   - Never use `--no-verify` to skip `.githooks/`.
5. **Pull request:** Open one PR per issue into `main`, fill out `.github/pull_request_template.md`, and include `Closes #<N>` in the PR description.
6. **Never push directly to `main`:** `main` is protected by a GitHub Ruleset requiring PRs and green CI + Security checks.

### The human gate: QA → Accepted

| Status                            | Who may move an issue here                                                                                 |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `Backlog`, `Ready to development` | Human (planning)                                                                                           |
| `In progress`                     | Agent or human when starting work                                                                          |
| `QA`                              | **Agent maximum status** — signals "implemented, `npm run check` and CI are green, ready for human review" |
| `Accepted`                        | **HUMAN ONLY**, after verifying the PR and behavior                                                        |
| `Done`                            | Automatically or by human **after** the PR is merged into `main`                                           |

**Hard rule for AI agents:**

- AI agents may move an issue **at most to `QA`**.
- AI agents must **NEVER** move an issue to `Accepted` or `Done`, must **NEVER** apply the `qa-accepted` label, and must **NEVER** merge a pull request whose issue is not yet `Accepted`.
- This rule is enforced automatically by `.claude/settings.json` (`scripts/claude-guard.mjs`) and `.github/workflows/guardrails.yml` (`scripts/check-qa-gate.mjs`).

### Security check policy

Every pull request runs `.github/workflows/security.yml` (`npm audit --audit-level=high`, `gitleaks` secret scanning, and `CodeQL` static analysis). When any security check fails:

1. **Fix the root cause first:**
   - Dependency vulnerability (`npm audit`): upgrade/replace the affected package or resolve transitive overrides cleanly, re-verify `npm run check` and `npm audit --audit-level=high`.
   - Secret leak (`gitleaks`): remove the credential from code and git history, rotate/revoke the exposed secret immediately, and use environment variables (`.env` is gitignored).
   - Code scan finding (`CodeQL`): refactor the vulnerable code path (e.g., input validation, safe path handling, prototype-pollution protection) and add a regression test.
2. **Justify only when strictly unavoidable:** If a finding is a verified false positive or has no upstream fix yet, document the exact CVE/rule, exploitability analysis, compensating controls, and expiry date in the PR description for **human sign-off**.
3. **NEVER silence security checks:** Never delete, skip, `continue-on-error: true`, disable rules globally, or lower `--audit-level` to make CI pass.

### Protected harness files

Agents working on normal feature or bug issues must **not** weaken or bypass `.github/workflows/*`, `.githooks/*`, `.claude/settings.json`, or `scripts/check-*.mjs`. Changes to harness files require a dedicated `harness`-labeled issue and explicit human review.

## Definition of done

An issue is ready for an agent to move to **`QA`** only when **all** of the following are true:

- [ ] Every item in the issue's `"Done when"` checklist is satisfied.
- [ ] New or modified logic has automated Vitest tests covering happy paths and edge cases.
- [ ] `npm run check` passes locally with zero errors or warnings (`format:check`, `lint`, `typecheck`, `test`).
- [ ] All commits follow Conventional Commits, include `Refs #<N>`, and include `Co-Authored-By:`.
- [ ] Branch matches `<type>/<issue-number>-<short-description>`.
- [ ] Pull request fills `.github/pull_request_template.md`, contains `Closes #<N>`, and passes all CI, Guardrails, and Security workflows.
- [ ] Issue status on the GitHub Project board is moved to `QA` (never `Accepted` or `Done`).

An issue reaches **`Done`** only after a **human** inspects the PR, moves the issue from `QA` → `Accepted`, and merges the PR into `main`.

## Testing

- **Test runner:** Vitest (`npm run test` / `npm run test:watch`).
- **Location:**
  - Harness & script tests: `tests/*.test.ts`
  - Pure game rule tests (when implemented): `shared/**/*.test.ts` (minimum 3 dedicated rule test files: e.g., grid/wiring rules, lighting/shadow rules, win/lose & round lifecycle)
  - Server & bot tests (when implemented): `server/**/*.test.ts` (verify bots use the exact same input pipeline as humans and never mutate state directly)
- **Rules for writing tests:**
  - Tests must be deterministic (inject clocks/RNG seeds; no flaky `setTimeout` sleeps).
  - Never stub out the core logic under test just to make a test pass.
  - Every bug fix must include a regression test that fails before the fix and passes after.
- **Agent evals (`evals/`):**
  - Evals are **not** part of `npm run test`; they live in `evals/<task-name>/` (`task.md` + `check.mjs`) and run via `npm run evals`.
  - Every eval's `check.mjs` must fail on an unsolved baseline and exit `0` only when the task's specification is genuinely satisfied.
  - **Isolated evaluation mode:** When solving an `evals/<task-name>/task.md` benchmark inside an isolated temporary worktree (`.eval-tmp/`), operate locally without creating GitHub issues, branches, or PRs; editing the files specified by `task.md` is explicitly permitted inside that temporary worktree.
