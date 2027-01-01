import {Theme} from 'dfx-theme';

/**
 * t(general.themes.system, general.themes.light, general.themes.dark)
 * i(bootstrapLaptop)
 * i(bootstrapSunFill)
 * i(bootstrapMoonStarsFill)
 */
export const themeOptions = [
  {
    value: 'system',
    icon: 'bootstrapLaptop',
  },
  {
    value: 'light',
    icon: 'bootstrapSunFill',
  },
  {
    value: 'dark',
    icon: 'bootstrapMoonStarsFill',
  },
] satisfies {value: Theme; icon: string}[];
