import {expect, test} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import sharp from 'sharp';

import {STATE_FILE, login, storageState} from './api';

const TARGET = join(__dirname, '../../.github/screenshots');

interface Screenshot {
  /** File name in `.github/screenshots` */
  name: string;
  /** `:name` is replaced with an id from the seed */
  path: string;
  /** Text or element that shows that the data arrived */
  ready: string;
  scrollToEnd?: boolean;
}

const SCREENSHOTS: Screenshot[] = [
  {name: 'team_dashboard', path: '/t/:team/m', ready: 'text=Active Monitors'},
  {name: 'monitor_info', path: '/t/:team/m/:monitor', ready: 'text=Uptime'},
  {name: 'monitor_info_2', path: '/t/:team/m/:monitor', ready: 'text=Uptime', scrollToEnd: true},
  {name: 'monitor_settings', path: '/t/:team/m/:monitor?tab=settings', ready: 'main form'},
  {name: 'monitor_notifications', path: '/t/:team/m/:monitor?tab=notifications', ready: 'td'},
  {name: 'status_page_edit', path: '/t/:team/status-pages/:slug', ready: 'main form'},
  {name: 'teams', path: '/t', ready: 'text=Acme Mobile'},
  {name: 'team_settings', path: '/t/:team/edit', ready: 'main form'},
  {name: 'team_members', path: '/t/:team/edit/members', ready: 'td'},
  {name: 'instance_settings', path: '/settings/overview', ready: 'main form'},
  {name: 'profile_settings', path: '/profile', ready: 'main form'},
  {name: 'profile_security', path: '/profile/security', ready: 'main form'},
];

/** Light on the left, dark on the right, with round corners that are transparent */
async function split(light: Buffer, dark: Buffer, file: string) {
  const {width, height} = await sharp(light).metadata();
  const svg = (content: string) =>
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${content}</svg>`,
    );
  const rightSide = svg(
    `<polygon points="${width * 0.62},0 ${width},0 ${width},${height} ${width * 0.38},${height}"/>`,
  );
  const border = svg(
    `<rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="28" fill="none"
      stroke="#808080" stroke-opacity="0.45" stroke-width="4"/>`,
  );
  const corners = svg(`<rect width="${width}" height="${height}" rx="28"/>`);

  const darkSide = await sharp(dark)
    .ensureAlpha()
    .composite([{input: rightSide, blend: 'dest-in'}])
    .png()
    .toBuffer();
  await sharp(light)
    .ensureAlpha()
    .composite([{input: darkSide}, {input: border}, {input: corners, blend: 'dest-in'}])
    .webp({quality: 88, effort: 6, smartSubsample: true})
    .toFile(file);
}

for (const {name, path, ready, scrollToEnd} of SCREENSHOTS) {
  test(name, async ({browser, request}, testInfo) => {
    const state: Record<string, string> = JSON.parse(readFileSync(STATE_FILE, 'utf8'));
    const context = await browser.newContext({
      ...testInfo.project.use,
      reducedMotion: 'reduce',
      storageState: storageState({
        pu_theme: 'system',
        // Pages without a team show the whole sidebar as well
        pu_selected_team_id: JSON.stringify(state['team']),
        ...(await login(request)),
      }),
    });
    const page = await context.newPage();

    await page.goto(path.replaceAll(/:(\w+)/g, (_, key) => state[key]));
    await expect(page.locator(ready).filter({visible: true}).first()).toBeVisible({
      timeout: 15_000,
    });
    // Deferred blocks and charts follow after the first data
    await page.waitForTimeout(1500);

    if (scrollToEnd) {
      await page.evaluate(() => {
        const scrollers = [...document.querySelectorAll('main *')].filter(
          (it) =>
            /auto|scroll/.test(getComputedStyle(it).overflowY) && it.scrollHeight > it.clientHeight,
        );
        // The list of monitors on the left scrolls on its own
        const left = (it: Element) => it.getBoundingClientRect().left;
        scrollers.sort((a, b) => left(b) - left(a))[0].scrollTo(0, Number.MAX_SAFE_INTEGER);
      });
      await page.waitForTimeout(1500);
    }

    // The theme changes on the open page, so that both halves show the same data
    const capture = async (colorScheme: 'light' | 'dark') => {
      await page.emulateMedia({colorScheme});
      await page.waitForTimeout(700);
      return page.screenshot();
    };
    const light = await capture('light');
    const dark = await capture('dark');
    await context.close();

    await split(light, dark, join(TARGET, `${name}.webp`));
  });
}
