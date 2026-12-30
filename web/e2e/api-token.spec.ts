import {Page, expect, test} from '@playwright/test';

test('create, use and revoke an API token', async ({page, request}, testInfo) => {
  const name = `E2E ${testInfo.project.name} ${Date.now()}`;
  await page.goto('/profile');

  await page.locator('#api-token-create').click();
  await page.fill('#api-token-name', name);
  await page.locator('#api-token-team').click();
  await page.getByRole('option').first().click();

  const submitButton = page.locator('#api-token-submit');
  await expect(submitButton).toBeDisabled();
  await page.locator('#api-token-monitor').click();
  await page.getByRole('option', {name: 'Read', exact: true}).click();
  await expect(page.locator('#api-token-monitor')).toHaveText('Read');
  await expect(submitButton).toBeEnabled();

  // The token is only shown once, so the dialog must stay open until the answer arrives
  let answer = () => {};
  const answered = new Promise<void>((resolve) => (answer = resolve));
  await page.route('**/api/v1/api-token', async (route) => {
    if (route.request().method() === 'POST') await answered;
    await route.continue();
  });
  await submitButton.click();
  await expect(page.getByRole('button', {name: 'Cancel'})).toBeDisabled();
  answer();

  const token = (await page.locator('#api-token-value').innerText()).trim();
  expect(token).toMatch(/^pu_/);

  const headers = {Authorization: `Bearer ${token}`};
  const monitors = () => request.get('http://localhost:4200/api/v1/monitor', {headers});
  expect((await monitors()).status()).toBe(200);
  expect((await request.get('http://localhost:4200/api/v1/profile', {headers})).status()).toBe(403);

  await page.getByRole('button', {name: 'Done'}).click();

  const row = page.locator('#api-tokens tr', {hasText: name});
  await expect(row).toContainText('monitor:read');
  await row.getByRole('button', {name: 'Revoke API token'}).click();
  await page.getByRole('button', {name: 'Confirm'}).click();

  await expect(row).toHaveCount(0);
  expect((await monitors()).status()).toBe(401);
});

/** Answers the token list and revocations from memory, `revoked` delays the answer to a revocation */
async function mockTokens(page: Page, count: number, revoked = Promise.resolve()) {
  let tokens = Array.from({length: count}, (_, index) => ({
    id: `token-${index}`,
    name: `Token ${index}`,
    scopes: ['monitor:read'],
    team: {id: 'team', name: 'Team'},
    user: {id: 'user', name: 'User'},
    createdAt: new Date().toISOString(),
  }));
  await page.route(/\/api\/v1\/api-token(\/|\?)/, async (route) => {
    const url = new URL(route.request().url());
    if (route.request().method() === 'DELETE') {
      await revoked;
      tokens = url.searchParams.has('teamId')
        ? []
        : tokens.filter(({id}) => !url.pathname.endsWith(`/${id}`));
      await route.fulfill({json: {}});
      return;
    }
    const size = Number(url.searchParams.get('size'));
    const start = Number(url.searchParams.get('page')) * size;
    await route.fulfill({
      json: {numberOfItems: tokens.length, data: tokens.slice(start, start + size)},
    });
  });
}

test('shows the previous page after revoking the only API token of the last one', async ({
  page,
}) => {
  await mockTokens(page, 11);
  await page.goto('/profile?token-page=1');

  const revokeButtons = page.locator('#api-tokens').getByRole('button', {name: 'Revoke API token'});
  await expect(revokeButtons).toHaveCount(1);
  await revokeButtons.click();
  await page.getByRole('button', {name: 'Confirm'}).click();

  await expect(revokeButtons).toHaveCount(10);
  await expect(page).toHaveURL(/token-page=0/);
});

test('finishes revoking an API token although another one is clicked', async ({page}) => {
  let answer = () => {};
  await mockTokens(page, 2, new Promise<void>((resolve) => (answer = resolve)));
  await page.goto('/profile');

  const revokeButton = (name: string) =>
    page.locator('#api-tokens tr', {hasText: name}).getByRole('button', {name: 'Revoke API token'});
  await revokeButton('Token 0').click();
  const revocation = page.waitForRequest((it) => it.method() === 'DELETE');
  await page.getByRole('button', {name: 'Confirm'}).click();
  await revocation;
  await revokeButton('Token 1').click();
  answer();

  await expect(revokeButton('Token 0')).toHaveCount(0);
  await expect(revokeButton('Token 1')).toHaveCount(1);
});

test('revokes only the selected API tokens that are visible', async ({page}) => {
  await mockTokens(page, 12);
  await page.goto('/profile');

  const table = page.locator('#api-tokens');
  const checkbox = (name: string) =>
    table.locator('tr', {has: page.getByText(name, {exact: true})}).getByRole('checkbox');
  const revokeSelection = page.locator('#api-token-revoke-selection');
  await expect(revokeSelection).toBeDisabled();

  // A selected token on another page is not revoked
  await checkbox('Token 0').click();
  await expect(revokeSelection).toBeEnabled();
  await table.locator('button:has(ng-icon[name="lucideChevronRight"])').click();
  await expect(checkbox('Token 10')).toBeVisible();
  await expect(revokeSelection).toBeDisabled();

  await checkbox('Token 10').click();
  const revoked: string[] = [];
  page.on('request', (it) => {
    if (it.method() === 'DELETE') revoked.push(new URL(it.url()).pathname);
  });
  await revokeSelection.click();
  await page.getByRole('button', {name: 'Confirm'}).click();

  await expect(checkbox('Token 10')).toHaveCount(0);
  await expect(checkbox('Token 11')).toBeVisible();
  await expect(revokeSelection).toBeDisabled();
  expect(revoked).toEqual(['/api/v1/api-token/token-10']);
});

test('revokes all API tokens of a team', async ({page}) => {
  await mockTokens(page, 2);
  const teams = page.waitForResponse((it) => new URL(it.url()).pathname === '/api/v1/team');
  await page.goto('/t');
  const teamId = (await (await teams).json()).data[0].id;
  await page.goto(`/t/${teamId}/edit`);

  const revokeAll = page.locator('#api-token-revoke-all');
  await revokeAll.click();
  await expect(page.getByText('Revoke all API tokens of this team?')).toBeVisible();
  const revocation = page.waitForRequest((it) => it.method() === 'DELETE');
  await page.getByRole('button', {name: 'Confirm'}).click();

  const url = new URL((await revocation).url());
  expect(url.pathname + url.search).toBe(`/api/v1/api-token?teamId=${teamId}`);
  await expect(revokeAll).toBeDisabled();
});
