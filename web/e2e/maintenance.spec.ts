import {Page, expect, test} from '@playwright/test';

/** Creates two monitors and returns the id of the team */
async function prepare(page: Page, name: string) {
  const teams = page.waitForResponse((it) => new URL(it.url()).pathname === '/api/v1/team');
  await page.goto('/t');
  const response = await teams;
  const teamId = (await response.json()).data[0].id;
  const authorization = (await response.request().allHeaders())['authorization']!;
  for (const suffix of ['A', 'B']) {
    const created = await page.request.post('/api/v1/monitor', {
      headers: {authorization},
      data: {
        teamId,
        name: `${name} ${suffix}`,
        testIntervalSeconds: 3600,
        upsideDown: false,
        data: {_type: 'PING', ip: '127.0.0.1', port: 80},
        notificationMethodIds: [],
        tags: [],
      },
    });
    expect(created.ok()).toBe(true);
  }
  return teamId;
}

test('schedules, edits and starts maintenance', async ({page}, testInfo) => {
  const name = `E2E ${testInfo.project.name} ${Date.now()}`;
  const teamId = await prepare(page, name);
  await page.goto(`/t/${teamId}/maintenance/new`);

  // Saving an incomplete form explains what is missing
  const submit = page.locator('#maintenance-submit');
  await submit.click();
  await expect(page.getByText('This field is required')).toBeVisible();
  await expect(page.getByText('Select at least one monitor.')).toBeVisible();

  await page.fill('#title', name);
  await page.getByRole('radio', {name: /^Public/}).check();

  // Only the monitors that match the search are selected
  await page.fill('#monitors-search', name);
  await page.getByLabel('Select all').click();
  await expect(page.getByText(/2 of \d+ selected/)).toBeVisible();

  await page.getByRole('button', {name: '2 hr'}).click();
  await expect(page.locator('#maintenance-summary')).toContainText('2 hours');
  await page.locator('#ends-at-time').fill('');
  await submit.click();
  await expect(page.getByText('Choose an end date and time.')).toBeVisible();
  await page.getByRole('button', {name: '4 hr'}).click();

  await page.fill('#reminder-custom', '45');
  await page.getByRole('button', {name: 'Add', exact: true}).click();
  await expect(page.getByRole('button', {name: '45 minutes'})).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  const creation = page.waitForRequest((it) => it.method() === 'POST');
  await submit.click();
  const body = (await creation).postDataJSON();
  expect(body).toMatchObject({title: name, visibility: 'PUBLIC', startNow: false});
  expect(body.monitorIds).toHaveLength(2);
  expect([...body.reminderOffsetsMinutes].sort()).toEqual([15, 45]);
  expect(Date.parse(body.endsAt) - Date.parse(body.startsAt)).toBe(4 * 60 * 60 * 1000);

  // Everything is still there when it is edited
  await page.getByRole('link', {name}).click();
  await expect(page.locator('#title')).toHaveValue(name);
  await expect(page.locator('#maintenance-summary')).toContainText('4 hours');
  await expect(page.getByRole('radio', {name: /^Public/})).toBeChecked();
  await expect(page.getByRole('button', {name: '45 minutes'})).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.getByRole('radio', {name: /^Allow normal alerts/}).check();
  await submit.click();
  await expect(page.getByText('Maintenance updated.')).toBeVisible();
});

test('extends active maintenance', async ({page}, testInfo) => {
  const name = `E2E active ${testInfo.project.name} ${Date.now()}`;
  const teamId = await prepare(page, name);
  await page.goto(`/t/${teamId}/maintenance/new`);

  await page.fill('#title', name);
  await page.getByLabel('Start now').click();
  await page.getByRole('button', {name: '30 min', exact: true}).click();
  await page.getByLabel(`${name} A`).click();
  await page.getByRole('button', {name: 'Start maintenance'}).click();

  await page.getByRole('tab', {name: 'Active'}).click();
  await page.getByRole('link', {name}).click();
  await expect(page.locator('#title')).toHaveCount(0);
  await expect(page.getByText(`${name} A`)).toBeVisible();

  const update = page.waitForRequest((it) => it.method() === 'PUT');
  await page.getByRole('button', {name: '1 hr', exact: true}).click();
  await page.locator('#maintenance-submit').click();
  expect((await update).url()).toContain('/active');
  await expect(page.getByText('Maintenance updated.')).toBeVisible();
});

test('opens on a phone', async ({page}) => {
  const teams = page.waitForResponse((it) => new URL(it.url()).pathname === '/api/v1/team');
  await page.goto('/t');
  const teamId = (await (await teams).json()).data[0].id;
  await page.setViewportSize({width: 390, height: 844});
  await page.goto(`/t/${teamId}/maintenance/new`);

  await expect(page.locator('#title')).toBeVisible();
  await expect(page).toHaveURL(/\/maintenance\/new$/);
});
