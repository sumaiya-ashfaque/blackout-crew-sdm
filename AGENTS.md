# AGENTS.md

All AI coding agents (Codex, Copilot, Cursor, Gemini, Antigravity, Claude Code, etc.) working in this repository **must read and follow [`CLAUDE.md`](./CLAUDE.md)** before making any changes.

`CLAUDE.md` is the single source of truth for:

- **Repository layout** and architectural invariants for **Blackout Crew**
- **Commands** (`npm run dev`, `npm run test`, `npm run check`, `npm run evals`)
- **Workflow** (issue-first, `<type>/<N>-<desc>` branches, Conventional Commits with `Refs #N` and `Co-Authored-By:`, PR template with `Closes #N`)
- **The human gate (`QA` → `Accepted`)**: agents may move issues at most to `QA`, and must **never** set `Accepted` or `Done` or merge unaccepted PRs
- **Security check policy**: fix or justify security findings (`npm audit`, `gitleaks`, `CodeQL`), never silence them
- **Testing** and **Definition of done**

## Reusable agent skills

Structured task playbooks live in `.claude/skills/`:

- [`.claude/skills/start-issue/SKILL.md`](./.claude/skills/start-issue/SKILL.md) — start work on an assigned GitHub issue
- [`.claude/skills/open-pr/SKILL.md`](./.claude/skills/open-pr/SKILL.md) — verify checks, open a PR, and hand off to `QA`
- [`.claude/skills/add-game-rule/SKILL.md`](./.claude/skills/add-game-rule/SKILL.md) — add a game rule with TDD tests and bot parity
- [`.claude/skills/run-evals/SKILL.md`](./.claude/skills/run-evals/SKILL.md) — run `evals/` and record harness improvements

## First-time setup

```bash
npm install
npm run setup:hooks
npm run check
```
