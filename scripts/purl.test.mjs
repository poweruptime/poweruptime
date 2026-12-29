import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {tmpdir} from 'node:os';
import {resolve} from 'node:path';
import {after, before, beforeEach, test} from 'node:test';

const purl = resolve(import.meta.dirname, '../purl');
// Set PURL_SHELL to test another shell than the one behind /bin/sh
const shell = process.env.PURL_SHELL ?? '/bin/sh';
const token = 'pu_secret-Token_1';

const directory = mkdtempSync(resolve(tmpdir(), 'purl-test-'));
let server;
let url;
let requests;
let respond;

before(async () => {
  server = createServer(async (request, response) => {
    let body = '';
    for await (const chunk of request) body += chunk;
    requests.push({method: request.method, url: request.url, headers: request.headers, body});
    respond(response, requests.length);
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  url = `http://127.0.0.1:${server.address().port}`;
});

beforeEach(() => {
  requests = [];
  respond = json(200, {ok: true});
});

after(() => {
  server.close();
  rmSync(directory, {recursive: true, force: true});
});

const json = (status, body) => (response) =>
  response.writeHead(status, {'Content-Type': 'application/json'}).end(JSON.stringify(body));

function run(args, {env = {}, input = ''} = {}) {
  return new Promise((done, reject) => {
    const child = spawn(shell, [purl, ...args], {
      // HOME keeps a .curlrc of the developer out of the tests
      env: {
        PATH: process.env.PATH,
        HOME: directory,
        POWERUPTIME_URL: url,
        POWERUPTIME_TOKEN: token,
        ...env,
      },
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => (stdout += chunk));
    child.stderr.on('data', (chunk) => (stderr += chunk));
    child.on('error', reject);
    child.on('close', (code) => done({code, stdout, stderr}));
    // Usage errors end the script before it reads stdin
    child.stdin.on('error', () => {});
    child.stdin.end(input);
  });
}

test('sends the token and prints only the body', async () => {
  const result = await run(['GET', '/monitor?statuses=DOWN&tags=a[0]']);

  assert.deepEqual(result, {code: 0, stdout: '{"ok":true}\n', stderr: ''});
  assert.equal(requests.length, 1);
  assert.equal(requests[0].method, 'GET');
  assert.equal(requests[0].url, '/api/v1/monitor?statuses=DOWN&tags=a[0]');
  assert.equal(requests[0].headers.authorization, `Bearer ${token}`);
  assert.equal(requests[0].headers['content-type'], undefined);
});

test('accepts a trailing slash in the URL and a path without a leading slash', async () => {
  await run(['GET', 'monitor'], {env: {POWERUPTIME_URL: `${url}/`}});

  assert.equal(requests[0].url, '/api/v1/monitor');
});

test('sends a body from text, a file and stdin unchanged', async () => {
  const body = '{\n  "title": "Größe \\n $HOME `id` %s"\n}\n';
  const file = resolve(directory, 'my body.json');
  writeFileSync(file, body);

  for (const [data, input] of [[body], [`@${file}`], ['@-', body]]) {
    requests = [];
    const result = await run(['POST', '/maintenance', '-d', data], {input});

    assert.equal(result.code, 0, result.stderr);
    assert.equal(requests[0].method, 'POST');
    assert.equal(requests[0].body, body);
    assert.equal(requests[0].headers['content-type'], 'application/json');
  }
});

test('prints nothing for an empty response', async () => {
  respond = (response) => response.writeHead(204).end();

  assert.deepEqual(await run(['POST', '/maintenance/1/finish']), {code: 0, stdout: '', stderr: ''});
});

test('keeps line breaks and large responses intact', async () => {
  const body = {text: 'a\nb\\n', items: Array(50_000).fill('0123456789')};
  respond = (response) => response.end(JSON.stringify(body, null, 2));

  const result = await run(['GET', '/monitor']);

  assert.deepEqual(JSON.parse(result.stdout), body);
});

test('prints API errors to stderr and exits with 1', async () => {
  respond = json(403, {codeName: 'API_TOKEN_SCOPE_MISSING'});

  const result = await run(['PUT', '/monitor/1/pause']);

  assert.equal(result.code, 1);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /PUT \/monitor\/1\/pause failed with HTTP 403/);
  assert.match(result.stderr, /API_TOKEN_SCOPE_MISSING/);
});

test('explains a rejected token', async () => {
  respond = (response) => response.writeHead(401).end();

  const result = await run(['GET', '/monitor']);

  assert.equal(result.code, 1);
  assert.match(result.stderr, /HTTP 401\. The token is invalid/);
});

test('does not follow redirects', async () => {
  respond = (response) => response.writeHead(301, {Location: 'https://other.example/'}).end();

  const result = await run(['GET', '/monitor']);

  assert.equal(result.code, 1);
  assert.equal(requests.length, 1);
  assert.match(result.stderr, /redirected to https:\/\/other\.example\//);
});

test('repeats a GET while the backend is down, but never a write', async () => {
  respond = (response, count) =>
    count === 1 ? json(503, {down: true})(response) : json(200, {ok: true})(response);
  assert.deepEqual(await run(['GET', '/monitor']), {code: 0, stdout: '{"ok":true}\n', stderr: ''});
  assert.equal(requests.length, 2);

  // The connection breaks after the request arrived
  respond = (response) => response.destroy();
  for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
    requests = [];
    assert.equal((await run([method, '/monitor/1'])).code, 3);
    assert.equal(requests.length, 1);
  }
});

test('ignores the curl configuration of the user', async () => {
  const curlrc = resolve(directory, '.curlrc');
  writeFileSync(curlrc, 'verbose\ninclude\nlocation\nretry = 1\n');
  try {
    assert.deepEqual(await run(['GET', '/monitor']), {
      code: 0,
      stdout: '{"ok":true}\n',
      stderr: '',
    });

    for (const [status, headers] of [
      [503, {}],
      [302, {Location: '/other'}],
    ]) {
      requests = [];
      respond = (response) => response.writeHead(status, headers).end();
      const result = await run(['POST', '/maintenance']);

      assert.equal(result.code, 1);
      assert.equal(requests.length, 1);
      assert.ok(!result.stderr.includes(token));
    }
  } finally {
    rmSync(curlrc);
  }
});

test('exits with 3 if the server is not reachable', async () => {
  const result = await run(['DELETE', '/monitor/1'], {
    env: {POWERUPTIME_URL: 'http://127.0.0.1:1'},
  });

  assert.equal(result.code, 3);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /Can't reach http:\/\/127\.0\.0\.1:1/);
});

test('warns about http, except for the own machine', async () => {
  // The proxy keeps the request for the remote address on this machine
  const env = {POWERUPTIME_URL: 'http://status.example.com', http_proxy: url};
  const result = await run(['GET', '/monitor'], {env});

  assert.equal(result.code, 0, result.stderr);
  assert.match(result.stderr, /token is sent unencrypted/);

  // Looks like localhost, but is not
  const lookalike = {...env, POWERUPTIME_URL: 'http://localhost.example.com'};
  assert.match((await run(['GET', '/monitor'], {env: lookalike})).stderr, /unencrypted/);
});

test('rejects wrong usage and configuration without sending a request', async () => {
  const cases = [
    [[], {}, /METHOD and PATH are required/],
    [['GET'], {}, /METHOD and PATH are required/],
    [['get', '/monitor'], {}, /Unknown method: get/],
    [['GET', '/monitor', 'extra'], {}, /Unexpected argument: extra/],
    [['GET', '/monitor', '-v'], {}, /Unknown option: -v/],
    [['GET', '/monitor', '-d', '{}'], {}, /can't have a body/],
    [['GET', '/monitor name'], {}, /Invalid URL/],
    [['POST', '/monitor', '-d'], {}, /-d needs a value/],
    [['POST', '/monitor', '-d', '{}', '-d', '{}'], {}, /only be used once/],
    [['POST', '/monitor', '-d', '@missing.json'], {}, /Can't read file: missing\.json/],
    [['GET', '/monitor'], {POWERUPTIME_URL: ''}, /POWERUPTIME_URL is not set/],
    [['GET', '/monitor'], {POWERUPTIME_URL: 'status.example.com'}, /must start with https/],
    [['GET', '/monitor'], {POWERUPTIME_TOKEN: ''}, /POWERUPTIME_TOKEN is not set/],
    [['GET', '/monitor'], {POWERUPTIME_TOKEN: 'pu_"\nurl = "x'}, /invalid characters/],
  ];
  for (const [args, env, message] of cases) {
    const result = await run(args, {env});
    assert.equal(result.code, 2, `${args.join(' ')}: ${result.stderr}`);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, message);
  }
  assert.equal(requests.length, 0);
});

test('shows help and version without configuration', async () => {
  const env = {POWERUPTIME_URL: '', POWERUPTIME_TOKEN: ''};

  assert.match((await run(['--help'], {env})).stdout, /^Usage: purl/);
  assert.match((await run(['--version'], {env})).stdout, /^purl \d+\.\d+\.\d+/);
});

test('keeps the token out of the arguments of curl', async () => {
  const log = resolve(directory, 'arguments');
  const fakeCurl = resolve(directory, 'curl');
  writeFileSync(
    fakeCurl,
    `#!/bin/sh\nprintf '%s\\n' "$@" > '${log}'\nPATH="$REAL_PATH" exec curl "$@"\n`,
  );
  chmodSync(fakeCurl, 0o755);
  try {
    const result = await run(['GET', '/monitor'], {
      env: {PATH: `${directory}:${process.env.PATH}`, REAL_PATH: process.env.PATH},
    });

    assert.equal(result.code, 0, result.stderr);
    assert.equal(requests[0].headers.authorization, `Bearer ${token}`);
    const args = readFileSync(log, 'utf8');
    assert.match(args, /\/api\/v1\/monitor/);
    assert.ok(!args.includes(token));
  } finally {
    rmSync(fakeCurl);
  }
});
