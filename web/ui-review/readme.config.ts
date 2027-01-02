import {defineConfig} from '@playwright/test';

import base from './playwright.config';

/** The screenshots of the README, apart from the review because they are written into the repository */
export default defineConfig({
  ...base,
  reporter: 'list',
  projects: [
    {name: 'seed', testMatch: 'seed.setup.ts'},
    {
      name: 'readme',
      testMatch: 'readme.spec.ts',
      dependencies: ['seed'],
      use: {viewport: {width: 1600, height: 1000}, deviceScaleFactor: 2},
    },
  ],
});
