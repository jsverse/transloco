/**
 * Deploys an uploaded artifact to GitHub Pages by its ID.
 *
 * Run by `.github/workflows/deploy-demo-app.yml` in place of `actions/deploy-pages`.
 * That action looks the artifact up by name right after it was uploaded, and fails
 * when GitHub's artifact list doesn't show it yet:
 * https://github.com/actions/deploy-pages/issues/451. The upload step already knows
 * the ID, which is all the Pages API needs, so nothing is looked up here.
 */
import { appendFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

const CREATE_ATTEMPTS = 5;
const MAX_STATUS_ERRORS = 10;
const TIMEOUT = 10 * 60 * 1000;
const INTERVAL = Number(process.env.POLL_INTERVAL_MS ?? 5000);

const FAILED_STATUSES = [
  'deployment_failed',
  'deployment_content_failed',
  'deployment_cancelled',
  'deployment_lost',
];

interface Deployment {
  id?: string | number;
  status_url?: string;
  page_url?: string;
}

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} must be set`);
  }
  return value;
}

const artifactId = Number(required('ARTIFACT_ID'));
const commit = required('GITHUB_SHA');
const token = required('GITHUB_TOKEN');
const deploymentsUrl = `${required('GITHUB_API_URL')}/repos/${required('GITHUB_REPOSITORY')}/pages/deployments`;

function api(url: string, body?: unknown): Promise<Response> {
  return fetch(url, {
    method: body ? 'POST' : 'GET',
    headers: {
      accept: 'application/vnd.github+json',
      authorization: `Bearer ${token}`,
      'x-github-api-version': '2022-11-28',
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(30_000),
  });
}

/** Proves to Pages which workflow run is deploying. Needs `id-token: write`. */
async function idToken(): Promise<string> {
  const response = await fetch(required('ACTIONS_ID_TOKEN_REQUEST_URL'), {
    headers: {
      authorization: `Bearer ${required('ACTIONS_ID_TOKEN_REQUEST_TOKEN')}`,
    },
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) {
    throw new Error(`Requesting an ID token returned ${response.status}`);
  }
  return ((await response.json()) as { value: string }).value;
}

async function createDeployment(): Promise<Deployment> {
  for (let attempt = 1; ; attempt++) {
    let failure: string;
    try {
      const response = await api(deploymentsUrl, {
        artifact_id: artifactId,
        pages_build_version: commit,
        oidc_token: await idToken(),
      });
      if (response.ok) {
        return (await response.json()) as Deployment;
      }
      failure = `${response.status} ${await response.text()}`;
    } catch (error) {
      failure = String(error);
    }
    if (attempt === CREATE_ATTEMPTS) {
      throw new Error(`Could not create the Pages deployment: ${failure}`);
    }
    console.log(
      `::warning::Creating the deployment failed, retrying: ${failure}`,
    );
    await sleep(INTERVAL * attempt);
  }
}

/** A deployment left pending would block the next one. Returns what came of it. */
async function cancel(id: string | number): Promise<string> {
  try {
    const response = await api(`${deploymentsUrl}/${id}/cancel`, {});
    return response.ok
      ? 'it was cancelled'
      : `cancelling it failed: ${response.status} ${await response.text()}`;
  } catch (error) {
    return `cancelling it failed: ${error}`;
  }
}

/** Cancelling the workflow run sends SIGINT, and SIGTERM a few seconds later. */
function cancelWhenAborted(id: string | number): void {
  let aborted = false;
  const abort = async () => {
    if (aborted) return;
    aborted = true;
    console.log(`::error::The run was aborted, ${await cancel(id)}`);
    process.exit(1);
  };
  process.on('SIGINT', abort);
  process.on('SIGTERM', abort);
}

async function waitUntilLive(id: string | number): Promise<void> {
  const deadline = Date.now() + TIMEOUT;
  let errors = 0;

  while (Date.now() < deadline) {
    await sleep(INTERVAL);
    try {
      const response = await api(`${deploymentsUrl}/${id}`);
      if (!response.ok) {
        throw new Error(`${response.status} ${await response.text()}`);
      }
      const { status } = (await response.json()) as { status: string };
      console.log(`Status: ${status}`);
      if (status === 'succeed') return;
      if (FAILED_STATUSES.includes(status)) {
        throw new DeploymentFailed(`GitHub Pages reported ${status}`);
      }
    } catch (error) {
      if (error instanceof DeploymentFailed) throw error;
      console.log(`::warning::Could not read the deployment status: ${error}`);
      if (++errors === MAX_STATUS_ERRORS) break;
    }
  }

  throw new Error(`The deployment did not finish, ${await cancel(id)}`);
}

class DeploymentFailed extends Error {}

try {
  const deployment = await createDeployment();
  const id = deployment.id ?? deployment.status_url?.split('/').pop() ?? commit;
  console.log(`Created deployment ${id} from artifact ${artifactId}`);

  cancelWhenAborted(id);
  await waitUntilLive(id);

  appendFileSync(
    required('GITHUB_OUTPUT'),
    `page_url=${deployment.page_url ?? ''}\n`,
  );
  console.log(`Deployed to ${deployment.page_url}`);
} catch (error) {
  console.log(
    `::error::${error instanceof Error ? error.message : String(error)}`,
  );
  process.exitCode = 1;
}
