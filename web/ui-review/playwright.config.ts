import {defineConfig} from '@playwright/test';

import {BASE_URL} from './api';

const capture = (device: string, theme: string, use: object) => ({
  name: `${device}-${theme}`,
  testMatch: 'capture.spec.ts',
  dependencies: ['seed'],
  metadata: {device, theme},
  use,
});
const desktop = {viewport: {width: 1440, height: 900}};
const mobile = {
  viewport: {width: 390, height: 844},
  deviceScaleFactor: 2,
  hasTouch: true,
  isMobile: true,
};

export default defineConfig({
  testDir: '.',
  outputDir: './output/test-results',
  fullyParallel: true,
  workers: 10,
  timeout: 60_000,
  reporter: [['list'], ['./gallery.ts']],
  use: {baseURL: BASE_URL, locale: 'en-US', timezoneId: 'Europe/Vienna'},
  projects: [
    {name: 'seed', testMatch: 'seed.setup.ts'},
    capture('desktop', 'light', desktop),
    capture('desktop', 'dark', desktop),
    capture('mobile', 'light', mobile),
    // The sidebar only stays open on windows that are wider than 1920 px
    {...capture('wide', 'light', {viewport: {width: 2048, height: 1152}}), grep: /dashboard-team/},
  ],
});
