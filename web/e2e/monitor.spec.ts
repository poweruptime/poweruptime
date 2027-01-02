import {Page, expect, test} from '@playwright/test';

/** What is needed for requests next to the page */
async function prepare(page: Page) {
  const teams = page.waitForResponse((it) => new URL(it.url()).pathname === '/api/v1/team');
  await page.goto('/t');
  const response = await teams;
  const teamId: string = (await response.json()).data[0].id;
  const headers = {authorization: (await response.request().allHeaders())['authorization']!};
  const create = async (name: string, data: object): Promise<string> => {
    const created = await page.request.post('/api/v1/monitor', {
      headers,
      data: {
        ...{teamId, name, data, testIntervalSeconds: 3600, upsideDown: false},
        ...{notificationMethodIds: [], tags: []},
      },
    });
    expect(created.ok(), await created.text()).toBe(true);
    return (await created.json()).id;
  };
  return {teamId, create};
}

const save = async (page: Page, method: 'POST' | 'PUT', button: string) => {
  const request = page.waitForRequest(
    (it) => it.method() === method && new URL(it.url()).pathname === '/api/v1/monitor',
  );
  await page.getByRole('button', {name: button}).click();
  const sent = await request;
  expect((await sent.response())?.ok()).toBe(true);
  return sent.postDataJSON();
};

test('keeps the address and the schedule of a push monitor', async ({page}, testInfo) => {
  const name = `E2E push ${testInfo.project.name} ${Date.now()}`;
  const {teamId, create} = await prepare(page);
  const pushId = Date.now().toString(36).padStart(12, 'x');
  const data = {_type: 'PUSH', pushId, cron: '0 2 * * *', gracePeriodSeconds: 7200};
  const id = await create(name, data);

  await page.goto(`/t/${teamId}/m/${id}?tab=settings`);
  await expect(page.locator('#pushUrl')).toHaveValue(new RegExp(`/push/${pushId}\\?`));
  await expect(page.locator('#cron')).toHaveValue('0 2 * * *');
  await expect(page.locator('#gracePeriod')).toHaveValue('2');
  await expect(page.locator('#gracePeriod-unit')).toHaveText('hours');

  await page.fill('#cron', '61 2 * * *');
  await page.getByRole('button', {name: 'Save Changes'}).click();
  await expect(page.getByText('Enter a cron expression with five fields')).toBeVisible();

  await page.fill('#cron', '30 2 * * *');
  const body = await save(page, 'PUT', 'Save Changes');
  expect(body.data).toEqual({...data, cron: '30 2 * * *'});
});

test('creates an HTTP monitor with headers and expected values', async ({page}, testInfo) => {
  const {teamId} = await prepare(page);
  await page.goto(`/t/${teamId}/new-monitor`);
  await page.fill('#name', `E2E http ${testInfo.project.name} ${Date.now()}`);
  await page.fill('#url', 'http://127.0.0.1/health');

  await page.getByRole('button', {name: 'Add header'}).click();
  await page.getByRole('button', {name: 'Add value'}).click();
  await page.getByRole('button', {name: 'Create monitor'}).click();
  await expect(page.getByText('This field is required')).toHaveCount(3);

  // What is not visible any more can't keep it from being saved
  await page.locator('#certificateExpiry').click();
  await page.fill('#certificateValidDaysLeft', '0');
  await page.locator('#certificateExpiry').click();

  await page.fill('#header0-name', 'X-Api-Key');
  await page.fill('#header0-value', 'secret');
  await page.fill('#json0-path', '$.queue');
  await page.locator('#json0-operator').click();
  await page.getByRole('option', {name: 'is less than'}).click();
  await page.fill('#json0-value', '100');
  const {data} = await save(page, 'POST', 'Create monitor');
  expect(data).toMatchObject({
    headers: [{name: 'X-Api-Key', value: 'secret'}],
    jsonAssertions: [{path: '$.queue', operator: 'LESS_THAN', value: '100'}],
  });

  await expect(page).toHaveURL(/\/m\/[^/]+$/);
  await page.goto(`${page.url()}?tab=settings`);
  await expect(page.locator('#header0-value')).toHaveValue('secret');
  await expect(page.locator('#json0-path')).toHaveValue('$.queue');
});

test('shows in advance if the expiry of a domain can be checked', async ({page}, testInfo) => {
  const hosts: (string | null)[] = [];
  await page.route('**/api/v1/monitor/domain-expiry?*', (route) => {
    const host = new URL(route.request().url()).searchParams.get('host');
    hosts.push(host);
    return route.fulfill({
      json:
        host === 'www.example.com'
          ? {status: 'KNOWN', domain: 'example.com', expiresAt: '2031-08-13T12:00:00Z'}
          : {status: 'NOT_PUBLISHED', domain: 'example.de', expiresAt: null},
    });
  });
  const {teamId} = await prepare(page);
  await page.goto(`/t/${teamId}/new-monitor`);
  await page.fill('#name', `E2E domain ${testInfo.project.name} ${Date.now()}`);
  await page.locator('#domainExpiry').click();
  const status = page.locator('#domainExpiryStatus');
  // Every letter makes another host, but only the last one counts
  await page.locator('#url').pressSequentially('https://www.example.com/a', {delay: 20});
  await expect(status).toHaveText('example.com expires on 13.08.2031.');

  // The rest of the address makes no difference
  await page.fill('#url', 'https://www.example.com/b');
  await expect(status).toHaveText('example.com expires on 13.08.2031.');
  await page.fill('#url', 'https://example.de');
  await expect(status).toContainText("doesn't publish when example.de expires");
  expect(hosts).toEqual(['www.example.com', 'example.de']);

  await page.fill('#domainValidDaysLeft', '30');
  const {data} = await save(page, 'POST', 'Create monitor');
  expect(data).toMatchObject({domainExpiry: true, domainValidDaysLeft: 30});

  await expect(page).toHaveURL(/\/m\/[^/]+$/);
  await page.goto(`${page.url()}?tab=settings`);
  await expect(page.locator('#domainValidDaysLeft')).toHaveValue('30');
});

test('shows the settings of a monitor for a server', async ({page}, testInfo) => {
  const {teamId, create} = await prepare(page);
  const id = await create(`E2E database ${testInfo.project.name} ${Date.now()}`, {
    ...{_type: 'POSTGRESQL', host: '127.0.0.1', port: 5433, username: 'reader'},
    ...{database: 'shop', query: 'SELECT 1', tls: true, ignoreTLS: false},
  });

  await page.goto(`/t/${teamId}/m/${id}?tab=settings`);
  await expect(page.locator('#host')).toHaveValue('127.0.0.1');
  await expect(page.locator('#port')).toHaveValue('5433');
  await expect(page.locator('#database')).toHaveValue('shop');
  await expect(page.locator('#username')).toHaveValue('reader');
  await expect(page.locator('#query')).toHaveValue('SELECT 1');
  await expect(page.getByRole('switch', {name: 'Encrypt the connection'})).toBeChecked();
  await expect(page.getByRole('switch', {name: 'Accept invalid certificates'})).not.toBeChecked();
});
