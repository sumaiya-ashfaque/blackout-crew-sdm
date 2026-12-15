import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { validatePrBody } from "./check-pr-guardrails.mjs";

const ACCEPTED_STATUSES = new Set(["accepted", "done"]);
const ACCEPTED_LABEL = "qa-accepted";

/**
 * Pure decision helper for the human QA -> Accepted gate.
 * @param {{ issueNumber: number | null; projectStatus?: string | null; issueLabels?: string[]; prLabels?: string[] }} state
 */
export function evaluateQaGate(state) {
  if (!state.issueNumber) {
    return {
      ok: false,
      reason:
        'PR description must include "Closes #<N>" so the human QA gate can verify the linked issue.',
    };
  }

  if (state.projectStatus) {
    const normalized = state.projectStatus.trim().toLowerCase();
    if (ACCEPTED_STATUSES.has(normalized)) {
      return {
        ok: true,
        reason: `Issue #${state.issueNumber} is "${state.projectStatus}" on the GitHub Project board.`,
      };
    }
    return {
      ok: false,
      reason: `Issue #${state.issueNumber} has Project Status "${state.projectStatus}". Only a human reviewer may move it from QA -> Accepted before merging.`,
    };
  }

  const allLabels = [...(state.issueLabels ?? []), ...(state.prLabels ?? [])].map((l) =>
    l.toLowerCase(),
  );
  if (allLabels.includes(ACCEPTED_LABEL)) {
    return {
      ok: true,
      reason: `Human reviewer applied the "${ACCEPTED_LABEL}" label for issue #${state.issueNumber}.`,
    };
  }

  return {
    ok: false,
    reason: `Issue #${state.issueNumber} is awaiting human QA acceptance. Move the issue to "Accepted" on the GitHub Project board (with PROJECT_TOKEN configured) or apply the human-only "${ACCEPTED_LABEL}" label.`,
  };
}

async function fetchProjectStatus(repo, issueNumber, token) {
  const [owner, name] = repo.split("/");
  const query = `
    query($owner: String!, $name: String!, $number: Int!) {
      repository(owner: $owner, name: $name) {
        issue(number: $number) {
          projectItems(first: 10) {
            nodes {
              fieldValueByName(name: "Status") {
                ... on ProjectV2ItemFieldSingleSelectValue {
                  name
                }
              }
            }
          }
        }
      }
    }
  `;
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query, variables: { owner, name, number: issueNumber } }),
  });
  if (!res.ok) return null;
  const json = await res.json();
  const nodes = json?.data?.repository?.issue?.projectItems?.nodes ?? [];
  for (const node of nodes) {
    const status = node?.fieldValueByName?.name;
    if (status) return status;
  }
  return null;
}

async function fetchIssueLabels(repo, issueNumber, token) {
  const res = await fetch(`https://api.github.com/repos/${repo}/issues/${issueNumber}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
    },
  });
  if (!res.ok) return [];
  const json = await res.json();
  return (json.labels ?? []).map((l) => l.name);
}

async function main() {
  const repo = process.env.GITHUB_REPOSITORY ?? "";
  const prBody = process.env.PR_BODY ?? "";
  const prLabels = (process.env.PR_LABELS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const projectToken = process.env.PROJECT_TOKEN ?? "";
  const githubToken = process.env.GITHUB_TOKEN ?? "";

  const parsed = validatePrBody(prBody);
  let projectStatus = null;
  let issueLabels = [];

  if (parsed.issueNumber && repo) {
    if (projectToken) {
      projectStatus = await fetchProjectStatus(repo, parsed.issueNumber, projectToken);
    }
    if (!projectStatus && githubToken) {
      issueLabels = await fetchIssueLabels(repo, parsed.issueNumber, githubToken);
    }
  }

  const result = evaluateQaGate({
    issueNumber: parsed.issueNumber,
    projectStatus,
    issueLabels,
    prLabels,
  });

  if (!result.ok) {
    console.error(`[Human QA Gate BLOCKED] ${result.reason}`);
    process.exit(1);
  }

  console.log(`[Human QA Gate PASSED] ${result.reason}`);
}

if (process.argv[1] && resolve(fileURLToPath(import.meta.url)) === resolve(process.argv[1])) {
  main();
}
