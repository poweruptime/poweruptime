import {expect, test} from '@playwright/test';

test('create, use and revoke an API token', async ({page, request}, testInfo) => {
  const name = `E2E ${testInfo.project.name} ${Date.now()}`;
  await page.goto('/profile');

  await page.locator('#api-token-create').click();
  await page.fill('#api-token-name', name);
  await page.locator('#api-token-team').selectOption({index: 1});

  const submitButton = page.locator('#api-token-submit');
  await expect(submitButton).toBeDisabled();
  await page.locator('#api-token-monitor').selectOption('read');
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
