/** Run with `node --test .github/workflows/scripts/deploy-pages.test.mts`. */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const script = join(import.meta.dirname, 'deploy-pages.mts');
const created = {
  status: 200,
  body: { id: 'dep', page_url: 'https://pages.test/' },
};

/** Runs the script against a fake GitHub that gives these answers in turn, repeating the last. */
async function deploy(
  creates: object[],
  statuses: object[],
  {
    cancelStatus = 200,
    // Text in the log, or 'create' for the create request, at which the run is cancelled
    abort = '',
    artifactId = '42',
    oidcStatus = 200,
    pollInterval = '1',
    cancelDelay = 0,
    abortWait = '5000',
  } = {},
) {
  const calls: { method?: string; url?: string; body: string }[] = [];
  let cancelRun = () => {};
  const next = (answers: object[]) =>
    (answers.length > 1 ? answers.shift() : answers[0]) as {
      status?: number;
      drop?: boolean;
      delay?: number;
      body: object;
    };
  const server = createServer(async (req, res) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    calls.push({ method: req.method, url: req.url, body });
    const answer =
      req.url === '/oidc'
        ? { status: oidcStatus, body: { value: 'oidc-token' } }
        : req.url?.endsWith('/cancel')
          ? { status: cancelStatus, delay: cancelDelay, body: {} }
          : next(req.method === 'POST' ? creates : statuses);
    if (abort === 'create' && req.method === 'POST' && answer === creates[0]) {
      cancelRun();
      // GitHub answers only after the signal arrived
      await new Promise((done) => setTimeout(done, 200));
    }
    if ('delay' in answer && answer.delay) {
      await new Promise((done) => setTimeout(done, answer.delay));
    }
    if ('drop' in answer && answer.drop) {
      req.socket.destroy();
      return;
    }
    res.writeHead(answer.status ?? 200).end(JSON.stringify(answer.body));
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const dir = mkdtempSync(join(tmpdir(), 'deploy-pages-'));
  const output = join(dir, 'output');
  writeFileSync(output, '');

  try {
    const child = spawn(process.execPath, [script], {
      env: {
        ...process.env,
        ARTIFACT_ID: artifactId,
        GITHUB_SHA: 'abc',
        GITHUB_TOKEN: 'token',
        GITHUB_API_URL: origin,
        GITHUB_REPOSITORY: 'o/r',
        GITHUB_OUTPUT: output,
        ACTIONS_ID_TOKEN_REQUEST_URL: `${origin}/oidc`,
        ACTIONS_ID_TOKEN_REQUEST_TOKEN: 'request-token',
        POLL_INTERVAL_MS: pollInterval,
        ABORT_WAIT_MS: abortWait,
      },
    });
    cancelRun = () => child.kill('SIGINT');
    let log = '';
    child.stdout.on('data', (chunk) => {
      log += chunk;
      if (abort && log.includes(abort)) child.kill('SIGINT');
    });
    const code = await new Promise((done) => child.on('close', done));
    return { code, log, calls, output: readFileSync(output, 'utf8') };
  } finally {
    server.close();
    rmSync(dir, { recursive: true });
  }
}

test(`GIVEN an uploaded artifact
    WHEN it is deployed
    THEN its ID is sent, nothing is looked up, and the page URL is output`, async () => {
  const { code, calls, output } = await deploy(
    [created],
    [{ body: { status: 'syncing_files' } }, { body: { status: 'succeed' } }],
  );

  assert.equal(code, 0);
  assert.equal(output, 'page_url=https://pages.test/\n');
  assert.deepEqual(
    calls.map(({ method, url }) => `${method} ${url}`),
    [
      'GET /oidc',
      'POST /repos/o/r/pages/deployments',
      'GET /repos/o/r/pages/deployments/dep',
      'GET /repos/o/r/pages/deployments/dep',
    ],
  );
  assert.deepEqual(JSON.parse(calls[1].body), {
    artifact_id: 42,
    pages_build_version: 'abc',
    oidc_token: 'oidc-token',
  });
});

test(`GIVEN GitHub errors once on create and once on status
    WHEN the artifact is deployed
    THEN it tries again and succeeds`, async () => {
  const { code } = await deploy(
    [{ status: 500, body: {} }, created],
    [{ status: 502, body: {} }, { body: { status: 'succeed' } }],
  );

  assert.equal(code, 0);
});

test(`GIVEN GitHub refuses the deployment
    WHEN the artifact is deployed
    THEN it fails with GitHub's answer, without trying again or cancelling`, async () => {
  const { code, log, calls } = await deploy(
    [{ status: 400, body: { message: 'bad artifact' } }],
    [],
  );

  assert.equal(code, 1);
  assert.match(log, /::error::.*400.*bad artifact/);
  assert.deepEqual(
    calls.map(({ method, url }) => `${method} ${url}`),
    ['GET /oidc', 'POST /repos/o/r/pages/deployments'],
  );
});

test(`GIVEN Pages reports that the deployment failed
    WHEN its status is read
    THEN the script fails and outputs no URL`, async () => {
  const { code, log, output } = await deploy(
    [created],
    [{ body: { status: 'deployment_failed' } }],
  );

  assert.equal(code, 1);
  assert.match(log, /::error::GitHub Pages reported deployment_failed/);
  assert.equal(output, '');
});

test(`GIVEN the status can't be read
    WHEN the script gives up
    THEN it cancels the deployment and fails`, async () => {
  const { code, calls, log } = await deploy(
    [created],
    [{ status: 500, body: {} }],
  );

  assert.equal(code, 1);
  assert.match(log, /::error::.*it was cancelled/);
  assert.equal(calls.at(-1)?.url, '/repos/o/r/pages/deployments/dep/cancel');
});

test(`GIVEN a deployment that can't be cancelled
    WHEN the script gives up
    THEN it says so`, async () => {
  const { code, log } = await deploy([created], [{ status: 500, body: {} }], {
    cancelStatus: 503,
  });

  assert.equal(code, 1);
  assert.match(log, /::error::.*cancelling it failed: 503/);
});

test(`GIVEN a pending deployment
    WHEN the workflow run is cancelled
    THEN the deployment is cancelled once and the script fails`, async () => {
  const { code, log, calls } = await deploy(
    [created],
    [{ body: { status: 'syncing_files' } }],
    { abort: 'Status:' },
  );

  assert.equal(code, 1);
  assert.match(log, /::error::The run was aborted, it was cancelled/);
  assert.equal(calls.filter(({ url }) => url?.endsWith('/cancel')).length, 1);
});

test(`GIVEN GitHub's answer to the create request is lost
    WHEN the next attempt is refused
    THEN the deployment that may exist is cancelled by its commit`, async () => {
  const { code, log, calls } = await deploy(
    [
      { drop: true, body: {} },
      { status: 400, body: { message: 'in progress' } },
    ],
    [],
  );

  assert.equal(code, 1);
  assert.match(log, /::error::.*400.*In case it was created, it was cancelled/);
  assert.equal(calls.at(-1)?.url, '/repos/o/r/pages/deployments/abc/cancel');
});

test(`GIVEN the create request is being retried
    WHEN the workflow run is cancelled
    THEN the deployment that may exist is cancelled by its commit`, async () => {
  const { code, calls } = await deploy([{ status: 500, body: {} }], [], {
    abort: 'retrying',
    // Long enough for the signal to arrive while it waits to try again
    pollInterval: '2000',
  });

  assert.equal(code, 1);
  assert.equal(calls.at(-1)?.url, '/repos/o/r/pages/deployments/abc/cancel');
});

test(`GIVEN an artifact ID that is not a number
    WHEN the script starts
    THEN it fails before asking GitHub for anything`, async () => {
  const { code, calls } = await deploy([created], [], { artifactId: 'none' });

  assert.equal(code, 1);
  assert.deepEqual(calls, []);
});

test(`GIVEN no ID token can be had
    WHEN the artifact is deployed
    THEN it fails without asking for a deployment or cancelling one`, async () => {
  const { code, calls } = await deploy([created], [], { oidcStatus: 500 });

  assert.equal(code, 1);
  assert.deepEqual([...new Set(calls.map(({ url }) => url))], ['/oidc']);
});

test(`GIVEN no deployment was asked for yet
    WHEN the workflow run is cancelled
    THEN nothing is cancelled`, async () => {
  const { code, log, calls } = await deploy([created], [], {
    oidcStatus: 500,
    abort: 'retrying',
    pollInterval: '2000',
  });

  assert.equal(code, 1);
  assert.match(log, /aborted before a deployment was asked for/);
  assert.deepEqual([...new Set(calls.map(({ url }) => url))], ['/oidc']);
});

test(`GIVEN the create request is on its way
    WHEN the workflow run is cancelled
    THEN it waits for GitHub's answer and cancels the deployment it names`, async () => {
  const { code, calls } = await deploy([created], [], { abort: 'create' });

  assert.equal(code, 1);
  assert.deepEqual(
    calls.map(({ method, url }) => `${method} ${url}`),
    [
      'GET /oidc',
      'POST /repos/o/r/pages/deployments',
      'POST /repos/o/r/pages/deployments/dep/cancel',
    ],
  );
});

test(`GIVEN a cancelled run whose cancel request is slow
    WHEN the wait before the next attempt ends
    THEN no further deployment is asked for`, async () => {
  const { code, calls } = await deploy([{ status: 500, body: {} }], [], {
    abort: 'retrying',
    // The signal arrives well within the wait, and the cancel outlasts it
    pollInterval: '1000',
    cancelDelay: 2500,
  });

  assert.equal(code, 1);
  assert.equal(
    calls.filter(({ url }) => url === '/repos/o/r/pages/deployments').length,
    1,
  );
});

test(`GIVEN GitHub is slow to answer the create request
    WHEN the workflow run is cancelled
    THEN it stops waiting and cancels by the commit`, async () => {
  const { code, calls } = await deploy([created], [], {
    abort: 'create',
    abortWait: '20',
  });

  assert.equal(code, 1);
  assert.ok(
    calls.some(({ url }) => url === '/repos/o/r/pages/deployments/abc/cancel'),
  );
});
