import {Page, expect, test} from '@playwright/test';

/** Creates two monitors, and others if needed, and returns what is needed for more requests */
async function prepare(page: Page, name: string, others = 0) {
  const teams = page.waitForResponse((it) => new URL(it.url()).pathname === '/api/v1/team');
  await page.goto('/t');
  const response = await teams;
  const teamId = (await response.json()).data[0].id;
  const authorization = (await response.request().allHeaders())['authorization']!;
  const monitorIds: string[] = [];
  const names = [`${name} A`, `${name} B`];
  for (let i = 0; i < others; i++) names.push(`Other ${Date.now()} ${i}`);
  for (const monitorName of names) {
    const created = await page.request.post('/api/v1/monitor', {
      headers: {authorization},
      data: {
        teamId,
        name: monitorName,
        testIntervalSeconds: 3600,
        upsideDown: false,
        data: {_type: 'TCP', host: '127.0.0.1', port: 80},
        notificationMethodIds: [],
        tags: [],
      },
    });
    expect(created.ok()).toBe(true);
    if (monitorIds.length < 2) monitorIds.push((await created.json()).id);
  }
  /** Relative to now in minutes, without a start it starts immediately */
  const create = async (title: string, startsIn?: number, more = {}) => {
    const time = (minutes: number) => new Date(Date.now() + minutes * 60_000).toISOString();
    const created = await page.request.post('/api/v1/maintenance', {
      headers: {authorization},
      data: {
        teamId,
        title,
        monitorIds,
        timeZone: 'Europe/Vienna',
        visibility: 'PUBLIC',
        alertBehavior: 'SUPPRESS',
        ...(startsIn ? {startsAt: time(startsIn)} : {startNow: true}),
        endsAt: time((startsIn ?? 0) + 60),
        ...more,
      },
    });
    expect(created.ok()).toBe(true);
    return (await created.json()).id as string;
  };
  return {teamId, create};
}

/** Opens a maintenance from the list, which may have more windows than fit on the first page */
async function openFromList(page: Page, teamId: string, name: string) {
  await expect(page).toHaveURL(/\/maintenance$/);
  await page.goto(`/t/${teamId}/maintenance?size=1000`);
  await page.getByRole('link', {name}).click();
}

test('schedules, edits and starts maintenance', async ({page}, testInfo) => {
  const name = `E2E ${testInfo.project.name} ${Date.now()}`;
  // Only long lists have a search
  const {teamId} = await prepare(page, name, 8);
  await page.goto(`/t/${teamId}/maintenance/new`);

  // Saving an incomplete form explains what is missing
  const submit = page.locator('#maintenance-submit');
  await submit.click();
  await expect(page.getByText('This field is required')).toBeVisible();
  await expect(page.getByText('Select at least one monitor.')).toBeVisible();

  await page.fill('#title', name);
  await page.getByText('Public', {exact: true}).click();

  // Only the monitors that match the search are selected
  const monitors = page.locator('pu-monitor-picker');
  await monitors.getByRole('textbox', {name: 'Search'}).fill(name);
  await expect(monitors.getByRole('option')).toHaveCount(2);
  await monitors.getByLabel('Select all 2 matches').click();
  await monitors.getByRole('textbox', {name: 'Search'}).fill('');
  await monitors.getByRole('button', {name: '2 selected'}).click();
  await expect(monitors.getByRole('option', {name})).toHaveCount(2);

  await page.getByRole('button', {name: '2 hr'}).click();
  await expect(page.locator('#maintenance-summary')).toContainText('2 hours');
  // Clicking it again keeps the duration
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
  await openFromList(page, teamId, name);
  await expect(page.locator('#title')).toHaveValue(name);
  await expect(page.locator('#maintenance-summary')).toContainText('4 hours');
  await expect(page.getByRole('radio', {name: /^Public/})).toBeChecked();
  await expect(page.getByRole('button', {name: '45 minutes'})).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.getByText('Allow normal alerts').click();
  await expect(page.getByRole('radio', {name: /^Allow normal alerts/})).toBeChecked();
  await submit.click();
  await expect(page.getByText('Maintenance updated.')).toBeVisible();
});

test('keeps the duration while the clock repeats an hour', async ({page}, testInfo) => {
  const name = `E2E clock ${testInfo.project.name} ${Date.now()}`;
  const {teamId, create} = await prepare(page, name);
  // The last Sunday in October, 01:30 in Vienna
  const october = new Date(Date.UTC(new Date().getUTCFullYear() + 1, 9, 31));
  october.setUTCDate(31 - october.getUTCDay());
  const start = october.getTime() - 30 * 60_000;
  const id = await create(name, 60, {
    startsAt: new Date(start).toISOString(),
    endsAt: new Date(start + 15 * 60_000).toISOString(),
  });
  await page.goto(`/t/${teamId}/maintenance/${id}`);
  // The page can still scroll a bit until the editors are loaded
  const editors = page.locator('pu-editor iframe');
  await expect(editors).toHaveCount(2);
  for (const editor of await editors.all()) {
    await expect(editor.contentFrame().locator('body[contenteditable=true]')).toBeVisible();
  }

  await page.getByRole('button', {name: '1 hr', exact: true}).click();
  await expect(page.locator('#ends-at-time')).toHaveValue('02:30');
  await expect(page.locator('#maintenance-summary')).toContainText('1 hour');
  const update = page.waitForRequest((it) => it.method() === 'PUT');
  await page.locator('#maintenance-submit').click();
  expect(Date.parse((await update).postDataJSON().endsAt)).toBe(start + 60 * 60_000);
  await expect(page.getByText('Maintenance updated.')).toBeVisible();

  // Typed in, it could be either of the two
  await page.locator('#ends-at-time').fill('02:45');
  await expect(page.locator('#maintenance-summary')).toHaveText('');
});

test('explains that the end has passed while the form was open', async ({page}, testInfo) => {
  const name = `E2E late ${testInfo.project.name} ${Date.now()}`;
  const {teamId, create} = await prepare(page, name);
  const id = await create(name, 60);
  await page.goto(`/t/${teamId}/maintenance/${id}`);
  await expect(page.locator('#maintenance-summary')).toContainText('1 hour');
  await page.fill('#title', `${name} changed`);
  await expect(page.locator('#maintenance-submit')).toBeEnabled();

  await page.clock.setFixedTime(Date.now() + 3 * 60 * 60_000);
  await page.locator('#maintenance-submit').click();
  await expect(page.getByText('The end must be in the future.')).toBeVisible();
});

test('tells about unsaved changes and discards them', async ({page}, testInfo) => {
  const name = `E2E unsaved ${testInfo.project.name} ${Date.now()}`;
  // Only long lists can show what is selected
  const {teamId, create} = await prepare(page, name, 8);
  const id = await create(name, 60);
  await page.goto(`/t/${teamId}/maintenance/${id}`);
  const submit = page.locator('#maintenance-submit');
  const summary = page.locator('#maintenance-summary');
  const unsaved = page.getByText('Unsaved changes', {exact: true});
  const discard = page.getByRole('button', {name: 'Discard changes'});
  await expect(page.getByText('All changes saved')).toBeVisible();
  await expect(submit).toBeDisabled();
  await expect(discard).toHaveCount(0);

  await page.fill('#title', `${name} changed`);
  await page.getByRole('button', {name: '2 hr'}).click();
  await page.getByRole('button', {name: '2 selected'}).click();
  await page.getByRole('option', {name: `${name} A`}).click();
  await page.getByText('Allow normal alerts').click();
  await expect(unsaved).toBeVisible();
  await expect(summary).toContainText('2 hours');
  await expect(submit).toBeEnabled();
  await discard.click();
  await expect(page.locator('#title')).toHaveValue(name);
  await expect(summary).toContainText('1 hour');
  await expect(page.getByText('Affected monitors: 2')).toBeVisible();
  await expect(page.getByRole('radio', {name: /^Pause checks/})).toBeChecked();
  await expect(page.getByText('All changes saved')).toBeVisible();
  await expect(submit).toBeDisabled();

  // Changing something back is not a change
  const started = page.getByRole('switch', {name: 'When it starts'});
  await started.click();
  await page.getByRole('button', {name: '2 hr'}).click();
  await expect(unsaved).toBeVisible();
  await started.click();
  await page.getByRole('button', {name: '1 hr', exact: true}).click();
  await expect(unsaved).toHaveCount(0);

  // Leaving asks first
  await page.fill('#title', `${name} changed`);
  const back = page.getByRole('navigation', {name: 'breadcrumb'}).getByText('Maintenance');
  await back.click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', {name: 'Cancel'}).click();
  await expect(page.locator('#title')).toHaveValue(`${name} changed`);
  await submit.click();
  await expect(page.getByText('Maintenance updated.')).toBeVisible();
  await expect(page.getByText('All changes saved')).toBeVisible();
  await back.click();
  await expect(page).toHaveURL(/\/maintenance$/);

  await page.goto(`/t/${teamId}/maintenance/new`);
  await page.fill('#title', name);
  await page.getByRole('button', {name: 'Cancel'}).click();
  await dialog.getByRole('button', {name: 'Leave'}).click();
  await expect(page).toHaveURL(/\/maintenance$/);
});

test('extends active maintenance', async ({page}, testInfo) => {
  const name = `E2E active ${testInfo.project.name} ${Date.now()}`;
  const {teamId} = await prepare(page, name);
  await page.goto(`/t/${teamId}/maintenance/new`);

  await page.fill('#title', name);
  await page.getByLabel('Start now').click();
  await page.getByRole('button', {name: '30 min', exact: true}).click();
  await page.getByRole('option', {name: `${name} A`}).click();
  await page.getByRole('button', {name: 'Start maintenance'}).click();

  await openFromList(page, teamId, name);
  await expect(page.locator('#title')).toHaveCount(0);
  await expect(page.getByText(`${name} A`, {exact: true})).toBeVisible();

  const update = page.waitForRequest((it) => it.method() === 'PUT');
  await page.getByRole('button', {name: '1 hr', exact: true}).click();
  await page.locator('#maintenance-submit').click();
  expect((await update).url()).toContain('/active');
  await expect(page.getByText('Maintenance updated.')).toBeVisible();
});

test('lists maintenance by status and manages it from the menu', async ({page}, testInfo) => {
  const name = `E2E list ${testInfo.project.name} ${Date.now()}`;
  const {teamId, create} = await prepare(page, name);
  await create(`${name} later`, 1);
  await create(`${name} now`, undefined, {
    internalDescription: '<p>Call <b>Alex</b></p><p>before the restart</p>',
  });
  const row = (title: string) => page.getByRole('row').filter({hasText: `${name} ${title}`});
  const openMenu = (title: string) => row(title).getByRole('button').click();
  await page.goto(`/t/${teamId}/maintenance?size=1000`);

  // Active and upcoming ones are shown without choosing anything
  await expect(row('now')).toContainText('Active');
  await expect(row('now')).toContainText('Call Alex · before the restart');
  await expect(row('now')).toContainText('Checks paused');
  await expect(row('later')).toContainText('Upcoming');

  await openMenu('now');
  await page.getByRole('menuitem', {name: 'End now'}).click();
  await page.getByRole('dialog').getByRole('button', {name: 'Cancel'}).click();
  await expect(row('now')).toContainText('Active');
  await openMenu('now');
  await page.getByRole('menuitem', {name: 'End now'}).click();
  await page.getByRole('dialog').getByRole('button', {name: 'Confirm'}).click();
  await expect(page.getByText('Maintenance ended.')).toBeVisible();
  await expect(row('now')).toHaveCount(0);

  await page.locator('#maintenance-states').click();
  await page.getByRole('option', {name: 'Completed'}).click();
  await page.keyboard.press('Escape');
  await expect(row('now')).toContainText('Completed');
  await expect(row('later')).toBeVisible();
  // The filter survives a reload
  await page.reload();
  await expect(row('now')).toContainText('Completed');

  await openMenu('later');
  await page.getByRole('menuitem', {name: 'Delete'}).click();
  await page.getByRole('dialog').getByRole('button', {name: 'Confirm'}).click();
  await expect(page.getByText('Maintenance deleted.')).toBeVisible();
  await expect(row('later')).toHaveCount(0);

  // Completed maintenance can only be read, except for its public updates
  await row('now').getByRole('link').click();
  await expect(page.getByRole('heading', {name: `${name} now`})).toBeVisible();
  await expect(page.getByText('before the restart')).toBeVisible();
  await expect(page.locator('#maintenance-no-details')).toHaveCount(0);
  await expect(page.locator('#maintenance-form')).toHaveCount(0);
  await expect(page.getByRole('button', {name: 'Add public update'})).toBeVisible();
});

test('changes pages and starts at the first one with another filter', async ({page}, testInfo) => {
  const name = `E2E pages ${testInfo.project.name} ${Date.now()}`;
  const {teamId, create} = await prepare(page, name);
  for (let i = 0; i < 11; i++) await create(`${name} ${i}`, 600 + i);
  await page.goto(`/t/${teamId}/maintenance?filter.state=UPCOMING`);

  await expect(page.locator('tbody tr')).toHaveCount(10);
  // First, previous, next and last page
  await page.locator('hlm-paginator li button').nth(2).click();
  await expect(page.locator('tbody tr').first()).toBeVisible();
  await expect(page).toHaveURL(/page=1/);

  await page.locator('#maintenance-states').click();
  await page.getByRole('option', {name: 'Active'}).click();
  await expect(page).not.toHaveURL(/page=1/);
  await expect(page).not.toHaveURL(/filter\.state/);
});

test('writes public updates without losing changes to the form', async ({page}, testInfo) => {
  const name = `E2E updates ${testInfo.project.name} ${Date.now()}`;
  const {teamId, create} = await prepare(page, name);
  await create(name, 60);
  await page.goto(`/t/${teamId}/maintenance?size=1000`);
  await page.getByRole('row').filter({hasText: name}).getByRole('button').click();
  await page.getByRole('menuitem', {name: 'Add public update'}).click();

  await page.fill('#title', `${name} changed`);
  const updates = page.locator('#maintenance-updates');
  const text = updates.frameLocator('iframe').locator('body');
  await text.click();
  await text.pressSequentially('We are preparing');
  await updates.getByRole('button', {name: 'Publish update'}).click();
  await expect(updates.locator('li')).toContainText('We are preparing');
  await expect(page.locator('#title')).toHaveValue(`${name} changed`);

  await updates.getByRole('button', {name: 'Edit'}).click();
  // The editor sets the text once it is loaded, which replaces anything typed before
  await expect(text).toHaveText('We are preparing');
  await text.click();
  await page.keyboard.press('End');
  await text.pressSequentially(' everything');
  await updates.getByRole('button', {name: 'Save'}).click();
  await expect(updates.locator('li')).toContainText('We are preparing everything');

  await updates.getByRole('button', {name: 'Delete'}).click();
  await page.getByRole('dialog').getByRole('button', {name: 'Confirm'}).click();
  await expect(updates.getByText('No updates yet.')).toBeVisible();
  await expect(page.locator('#title')).toHaveValue(`${name} changed`);
});

test('searches titles and monitors', async ({page}, testInfo) => {
  const name = `E2E search ${testInfo.project.name} ${Date.now()}`;
  const {teamId, create} = await prepare(page, name);
  await create(`${name} database`, 600);
  await create(`${name} router`, 601);
  await page.goto(`/t/${teamId}/maintenance?page=1&size=1`);

  const search = page.getByRole('textbox', {name: 'Search'});
  const rows = page.locator('tbody tr');
  // Typed key by key, nothing may get lost while the filter is written to the URL
  await search.pressSequentially(`${name} DATA`);
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText(`${name} database`);
  await expect(search).toHaveValue(`${name} DATA`);
  await expect(page).not.toHaveURL(/page=1/);
  await page.reload();
  await expect(rows).toContainText(`${name} database`);
  await expect(search).toHaveValue(`${name} DATA`);

  // Both windows affect this monitor
  await page.goto(`/t/${teamId}/maintenance?size=10`);
  await search.fill(`${name} b`);
  await expect(rows).toHaveCount(2);

  await search.fill(`${name} missing`);
  await expect(page.getByText('Nothing matches your filters.')).toBeVisible();
  await page.getByRole('button', {name: 'Show all'}).click();
  await expect(search).toHaveValue('');
  await expect(rows.first()).toBeVisible();
});

test('members read maintenance without changing it', async ({page}, testInfo) => {
  const name = `E2E member ${testInfo.project.name} ${Date.now()}`;
  const {teamId, create} = await prepare(page, name);
  const id = await create(name, 60, {publicDescription: '<p>Short interruptions</p>'});
  await page.route(`**/api/v1/team/${teamId}`, async (route) => {
    const response = await route.fetch();
    await route.fulfill({response, json: {...(await response.json()), role: 'MEMBER'}});
  });

  await page.goto(`/t/${teamId}/maintenance?size=1000`);
  const row = page.getByRole('row').filter({hasText: name});
  await expect(row).toContainText('Upcoming');
  await expect(row.getByRole('button')).toHaveCount(0);
  await expect(page.getByRole('link', {name: 'New maintenance'})).toHaveCount(0);

  await page.goto(`/t/${teamId}/maintenance/${id}?compose=true`);
  await expect(page.getByText('Only team admins can change this maintenance.')).toBeVisible();
  await expect(page.getByText('Short interruptions')).toBeVisible();
  await expect(page.getByText('No updates yet.')).toBeVisible();
  await expect(page.locator('#maintenance-form')).toHaveCount(0);
  await expect(page.getByRole('button', {name: 'Add public update'})).toHaveCount(0);
});

test('complains about completed maintenance without details', async ({page}, testInfo) => {
  const name = `E2E silent ${testInfo.project.name} ${Date.now()}`;
  const {teamId, create} = await prepare(page, name);
  const id = await create(name, undefined, {visibility: 'INTERNAL'});
  await page.goto(`/t/${teamId}/maintenance/${id}`);
  await page.getByRole('button', {name: 'End now'}).click();
  await page.getByRole('dialog').getByRole('button', {name: 'Confirm'}).click();

  await expect(page.locator('#maintenance-no-details')).toContainText('No details provided :(');
  await page.screenshot({path: testInfo.outputPath('no-details.png')});
});

test('shows ended maintenance although it can not be loaded again', async ({page}, testInfo) => {
  const name = `E2E ended ${testInfo.project.name} ${Date.now()}`;
  const {teamId, create} = await prepare(page, name);
  const id = await create(name);
  await page.goto(`/t/${teamId}/maintenance/${id}`);
  const finish = page.getByRole('button', {name: 'End now'});
  await expect(finish).toBeVisible();
  await page.route(`**/api/v1/maintenance/${id}`, (route) => route.fulfill({status: 500}));
  await finish.click();
  await page.getByRole('dialog').getByRole('button', {name: 'Confirm'}).click();

  await expect(page.getByText('Maintenance ended.')).toBeVisible();
  await expect(page.getByText('Completed', {exact: true})).toBeVisible();
  await expect(finish).toHaveCount(0);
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
