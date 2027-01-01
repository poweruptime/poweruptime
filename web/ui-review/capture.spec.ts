import AxeBuilder from '@axe-core/playwright';
import {expect, test} from '@playwright/test';
import {readFileSync, rmSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';

import {BASE_URL, STATE_FILE, login} from './api';
import {PAGES} from './pages';

/** Longer pages are cut off, lists that load while scrolling would never end */
const MAX_HEIGHT = 4000;

for (const reviewed of PAGES) {
  test(reviewed.name, async ({browser, request}, testInfo) => {
    const {theme, device} = testInfo.project.metadata as {theme: string; device: string};
    const viewport = testInfo.project.use.viewport!;
    const state: Record<string, string> = JSON.parse(readFileSync(STATE_FILE, 'utf8'));

    const file = `${reviewed.name}.${device}.${theme}`;
    const path = (suffix: string) => join(__dirname, 'output', `${file}${suffix}`);
    // Otherwise the gallery would show an earlier capture if this one fails
    rmSync(path('.json'), {force: true});

    const tokens = reviewed.anonymous ? undefined : await login(request);
    const storage = {
      pu_theme: theme,
      ...(tokens && {
        pu_auth_accessToken: JSON.stringify(tokens.accessToken),
        pu_auth_refreshToken: JSON.stringify(tokens.refreshToken),
      }),
    };
    const context = await browser.newContext({
      ...testInfo.project.use,
      colorScheme: theme as 'dark' | 'light',
      reducedMotion: 'reduce',
      storageState: {
        cookies: [],
        origins: [
          {
            origin: BASE_URL,
            localStorage: Object.entries(storage).map(([name, value]) => ({name, value})),
          },
        ],
      },
    });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));

    await page.goto(reviewed.path.replaceAll(/:(\w+)/g, (_, key) => state[key]));
    await expect(page.locator(reviewed.ready).filter({visible: true}).first()).toBeVisible({
      timeout: 15_000,
    });
    // Deferred blocks and charts follow after the first data
    await page.waitForTimeout(1500);

    await page.screenshot({path: path('.fold.png')});

    const layout = await page.evaluate(() => {
      const visible = [...document.querySelectorAll<HTMLElement>('body *')].filter(
        (it) => it.checkVisibility() && it.getClientRects().length > 0,
      );
      const isScroller = (it: Element) => /auto|scroll/.test(getComputedStyle(it).overflowY);
      const root = document.documentElement;
      const controls = visible.filter((it) =>
        it.matches('button, a[href], input, [role=combobox], [role=switch], [role=checkbox]'),
      );
      const small = controls.filter((it) => {
        const {width, height} = it.getBoundingClientRect();
        // Links in a text do not have to be 24 px, WCAG 2.5.8 excludes them
        return (width < 24 || height < 24) && getComputedStyle(it).display !== 'inline';
      });
      return {
        // How much is hidden in the page and in areas that scroll on their own
        hidden: Math.max(
          root.scrollHeight - root.clientHeight,
          ...visible.filter(isScroller).map((it) => it.scrollHeight - it.clientHeight),
        ),
        overflowX: root.scrollWidth - root.clientWidth,
        cutOffX: visible
          .filter((it) => /auto|scroll/.test(getComputedStyle(it).overflowX))
          .reduce((max, it) => Math.max(max, it.scrollWidth - it.clientWidth), 0),
        controls: controls.length,
        smallTargets: small.length,
        h1: visible.filter((it) => it.matches('h1')).map((it) => it.innerText.trim()),
      };
    });

    const {violations} = await new AxeBuilder({page})
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();

    // A taller window shows the areas that scroll on their own as well
    const height = Math.min(viewport.height + Math.max(layout.hidden, 0), MAX_HEIGHT);
    await page.setViewportSize({width: viewport.width, height});
    await page.waitForTimeout(500);
    await page.screenshot({path: path('.full.png')});

    writeFileSync(
      path('.json'),
      JSON.stringify({
        ...{name: reviewed.name, kind: reviewed.kind, path: reviewed.path, device, theme},
        ...{
          url: new URL(page.url()).pathname,
          screens: height / viewport.height,
          ...layout,
          errors,
        },
        axe: violations.map(({id, impact, help, nodes}) => ({
          ...{id, impact, help, count: nodes.length},
          example: nodes[0].html.slice(0, 300),
          detail: nodes[0].failureSummary,
        })),
      }),
    );
    await context.close();
  });
}
