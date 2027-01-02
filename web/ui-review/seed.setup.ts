import {expect, test} from '@playwright/test';
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';

import {ADMIN, BASE_URL, STATE_FILE, client, login} from './api';

const docker = (args: string[], input?: string) =>
  execFileSync('docker', ['compose', '-f', join(__dirname, 'compose.yml'), ...args], {
    ...{input, encoding: 'utf8', stdio: ['pipe', 'pipe', 'inherit']},
  });
const psql = (sql: string) =>
  docker(
    [
      ...['exec', '-T', 'poweruptime-db', 'psql', '-qtA', '-v', 'ON_ERROR_STOP=1'],
      ...['-U', 'poweruptime', 'poweruptime'],
    ],
    sql,
  ).trim();

/** Fills an empty instance. The ids are kept in a file, so that more runs reuse the same data. */
test('seed', async ({request}) => {
  test.setTimeout(120_000);

  const needsSetup = await (await request.get(`${BASE_URL}/api/v1/public/info/is-setup`)).json();
  if (!needsSetup.it) {
    // An earlier run that failed halfway leaves data that nothing can be captured from
    expect(existsSync(STATE_FILE), 'Incomplete seed, run `pnpm ui-review:down` first').toBe(true);
    test.skip(true, 'Already seeded');
  }
  rmSync(STATE_FILE, {force: true});

  const created = await request.post(`${BASE_URL}/api/v1/public/setup`, {
    data: {name: 'Alex Admin', email: ADMIN.email},
  });
  expect(created.ok(), await created.text()).toBe(true);

  // The first password is only in the invitation
  let oldPassword: string | null = null;
  await expect(async () => {
    const mails = await request.get(`${BASE_URL}/api/v1/public/temp-notification`);
    const link = (await mails.text()).match(/http:\/\/localhost:\d+\/auth\/login\?[^"\\\s]+/)?.[0];
    oldPassword = new URL(link!.replaceAll('&amp;', '&')).searchParams.get('onetimePassword');
    expect(oldPassword).toBeTruthy();
  }).toPass({timeout: 15_000});
  const changed = await request.post(`${BASE_URL}/api/v1/auth/passwordChange`, {
    data: {email: ADMIN.email, oldPassword, newPassword: ADMIN.password},
  });
  expect(changed.ok(), await changed.text()).toBe(true);

  const api = client(request, (await login(request)).accessToken);

  const user = await api.post('/user', {
    ...{name: 'Sam Support', email: 'sam@acme.test', role: 'USER'},
    ...{activated: true, sendInvitation: false, password: ADMIN.password},
  });
  await api.post('/user', {
    ...{name: 'Robin Reader', email: 'robin@acme.test', role: 'USER'},
    ...{activated: false, sendInvitation: false, password: ADMIN.password},
  });

  const team = await api.post('/team', {name: 'Acme Platform'});
  const otherTeams: Record<string, string[]> = {
    'Acme Mobile': ['iOS API', 'Android API', 'Push gateway', 'App config', 'Crash reports'],
    'Data & Analytics': ['Event pipeline', 'Reports', 'Metabase', 'Airflow'],
    'Internal tooling': ['Wiki', 'CI runners', 'Package registry', 'Secrets vault', 'Backups'],
    'Customer success': ['Help center', 'Live chat', 'CRM sync'],
  };
  const teamIds: Record<string, string> = {};
  for (const name of Object.keys(otherTeams)) {
    teamIds[name] = (await api.post('/team', {name})).id;
  }
  // Robin's invitation stays open, Sam would have to accept one by mail
  await api.post(`/team/${team.id}/user`, {email: 'robin@acme.test', role: 'MEMBER'});
  psql(`update team_user set created_at = created_at - interval '8 months';
        insert into team_user (team_id, user_id, role, inviter_id, created_at)
        select t.id, u.id, 'M', a.id, now() - interval '5 months' from team t, "user" u, "user" a
        where t.public_id = '${team.id}' and u.public_id = '${user.id}' and a.email = '${ADMIN.email}'`);

  const method = (name: string, data: object, useByDefault = false) =>
    api.post('/notification-method', {
      ...{teamId: team.id, name, data, useByDefault},
      ...{monitorIds: [], testSend: false},
    });
  const slack = await method(
    'Slack #incidents',
    {_type: 'SLACK', url: 'http://hooks.acme.test/slack', displayName: 'poweruptime'},
    true,
  );
  const email = await method('On-call email', {
    ...{_type: 'EMAIL', to: ['oncall@acme.test'], host: 'mail.acme.test', port: 587},
    ...{username: 'alerts', password: 'secret', security: 'NONE_STARTTLS', ignoreTLSErrors: false},
  });
  await method('Discord #ops', {_type: 'DISCORD', url: 'http://hooks.acme.test/discord'});

  const production = {name: 'production', variant: 'RED'};
  const internal = {name: 'internal', variant: 'BLUE'};
  const customer = {name: 'customer-facing', variant: 'GREEN'};
  const http = (url: string) => ({
    ...{_type: 'HTTP', url, method: 'GET', contentType: 'JSON'},
    ...{allowedStatusCodeRanges: ['200 - 299'], ignoreTLS: false, certificateExpiry: false},
  });
  const monitors: Record<string, string> = {};
  const monitor = async (name: string, data: object, tags: object[], more = {}) => {
    const {id} = await api.post('/monitor', {
      ...{teamId: team.id, name, data, tags, testIntervalSeconds: 60, upsideDown: false},
      ...{notificationMethodIds: [slack.id, email.id], ...more},
    });
    monitors[name] = id;
  };
  await monitor('Marketing website', http('http://www.acme.test'), [production, customer], {
    description: 'Public website and landing pages, served by the CDN.',
  });
  await monitor('Checkout API', http('http://checkout.acme.test/health'), [production, customer], {
    description: 'Takes payments. Page the on-call engineer when it is down.',
    retries: 2,
    resendAfter: 10,
  });
  await monitor('Public API', http('http://api.acme.test/v1/health'), [production, customer]);
  await monitor('Legacy billing', http('http://legacy.acme.test/ping'), [internal]);
  await monitor('Documentation', http('http://docs.acme.test'), [customer]);
  await monitor('Single sign-on', http('http://auth.acme.test/ready'), [production]);
  await monitor('Redis cache', {_type: 'TCP', host: 'cache.acme.test', port: 80}, [internal]);
  await monitor('Data warehouse import', http('http://api.acme.test/import'), [internal]);
  await monitor('Staging environment', http('http://www.acme.test/staging'), [internal]);
  await monitor('Old newsletter service', http('http://www.acme.test/newsletter'), []);

  for (const [name, names] of Object.entries(otherTeams)) {
    for (const it of names) {
      await monitor(it, http('http://www.acme.test'), [], {
        teamId: teamIds[name],
        notificationMethodIds: [],
      });
    }
  }

  // A check that is still running would refer to rows that the history deletes
  await expect(async () => {
    expect(psql(`select count(*) from check_result where status = 'P'`)).toBe('0');
  }).toPass({timeout: 30_000});

  await api.put(`/monitor/${monitors['Staging environment']}/pause`);
  await api.delete(`/monitor/${monitors['Old newsletter service']}`);
  psql(readFileSync(join(__dirname, 'history.sql'), 'utf8'));

  const statusPage = await api.post('/status-page', {
    ...{teamId: team.id, name: 'Acme Status', slug: 'acme', domainNames: []},
    description: 'Live status of all Acme services.',
    footer: 'Questions? Write to support@acme.test.',
    groups: [
      {
        name: 'Customer services',
        monitorIds: ['Marketing website', 'Checkout API', 'Public API'].map((it) => monitors[it]),
      },
      {name: 'Internal', monitorIds: ['Legacy billing', 'Redis cache'].map((it) => monitors[it])},
    ],
  });
  await api.post('/status-page', {
    ...{teamId: team.id, name: 'Developer status', slug: 'acme-dev', domainNames: []},
    groups: [{name: 'APIs', monitorIds: [monitors['Public API']]}],
  });

  const maintenance = (title: string, startsIn: number, minutes: number, more = {}) => {
    const at = (offset: number) => new Date(Date.now() + offset * 60_000).toISOString();
    return api.post('/maintenance', {
      ...{teamId: team.id, title, timeZone: 'Europe/Vienna', visibility: 'PUBLIC'},
      ...{alertBehavior: 'SUPPRESS', monitorIds: [monitors['Checkout API']]},
      ...(startsIn ? {startsAt: at(startsIn)} : {startNow: true}),
      ...{endsAt: at(startsIn + minutes), ...more},
    });
  };
  const active = await maintenance('Data warehouse migration', 0, 180, {
    monitorIds: [monitors['Data warehouse import']],
    publicDescription: 'We move the data warehouse to new hardware. Reports may be delayed.',
  });
  await api.post(`/maintenance/${active.id}/updates`, {
    body: 'The first half of the data is copied.',
  });
  await maintenance('Database upgrade to PostgreSQL 18', 60 * 26, 120, {
    monitorIds: [monitors['Checkout API'], monitors['Public API'], monitors['Single sign-on']],
    reminderOffsetsMinutes: [15, 1440],
  });
  await maintenance('Rotate TLS certificates', 60 * 24 * 6, 30, {
    visibility: 'INTERNAL',
    alertBehavior: 'ALLOW',
  });
  const done = await maintenance('Restart load balancer', 0, 15);
  await api.post(`/maintenance/${done.id}/finish`);

  await api.post('/api-token', {
    ...{teamId: team.id, name: 'GitHub Actions deploy'},
    scopes: ['maintenance:read', 'maintenance:write'],
  });

  // Uptimes are cached for ten minutes and were calculated before the history existed
  docker(['restart', 'poweruptime-backend']);
  await expect(async () => {
    expect((await request.get(`${BASE_URL}/api/v1/public/info/is-setup`)).ok()).toBe(true);
  }).toPass({timeout: 60_000});
  // All monitors are pending after a start, their first check follows within two minutes
  psql(`update monitor set status = case name when 'Legacy billing' then 'D' else 'U' end
        where status = 'P'`);

  const down = monitors['Legacy billing'];
  const [checkResult, notification] = psql(
    `select c.public_id, n.public_id from notification n
       join check_result c on c.id = n.check_result_id
       join monitor m on m.id = c.monitor_id
     where m.public_id = '${down}' and n.status = 'D' order by n.created_at desc limit 1`,
  ).split('|');
  mkdirSync(join(__dirname, 'output'), {recursive: true});
  writeFileSync(
    STATE_FILE,
    JSON.stringify({
      ...{team: team.id, monitor: monitors['Checkout API'], down, checkResult, notification},
      ...{method: slack.id, slug: statusPage.slug, user: user.id},
      maintenance: active.id,
    }),
  );
});
