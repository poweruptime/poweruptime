import {format, parseISO} from 'date-fns';

import {BackendType} from '@app/api';

export const calculatePingChart = (checkResults: BackendType['CheckResultMinResponse'][]) => {
  // Keep missing pings as null so the chart renders them as gaps instead of 0 ms measurements.
  const data = checkResults.map((cr) => ({name: cr.createdAt, value: cr.pingMs ?? null})).reverse();

  const values = data.map((d) => d.value).filter((v) => v !== null);

  const smallest = Math.min(...values);
  const biggest = Math.max(...values);

  // Sort by timestamp
  data.sort((a, b) => new Date(a.name).getTime() - new Date(b.name).getTime());

  const smallestValue = Math.max(Math.floor(smallest / 50) * 50, 0);
  const highestValue = Math.ceil(biggest / 50) * 50;

  return {
    data,
    smallestValue,
    highestValue,
  };
};

/** `yyyy-MM-dd` is a day in the time zone of the user, `new Date()` would read it as UTC */
const toDate = (date: Date | string) => (typeof date === 'string' ? parseISO(date) : date);

export function toBackendDate(dateString: Date | string): string {
  return format(toDate(dateString), 'yyyy-MM-dd');
}

export function toBackendDateTime(dateString: Date | string): string {
  return format(dateString, "yyyy-MM-dd'T'HH:mm:ss.SSSXX");
}

export function dateToDateTime(
  dateString: string | Date,
  hours = 0,
  minutes = 0,
  seconds = 0,
  milliseconds = 0,
): string {
  const date = new Date(toDate(dateString));

  date.setHours(hours);
  date.setMinutes(minutes);
  date.setSeconds(seconds);
  date.setMilliseconds(milliseconds);

  return toBackendDateTime(date);
}

export const TailwindBreakpoints = {
  xs: '(max-width: 639.98px)', // Small
  sm: '(min-width: 640px) and (max-width: 767.98px)', // Small
  md: '(min-width: 768px) and (max-width: 1023.98px)', // Medium
  lg: '(min-width: 1024px) and (max-width: 1279.98px)', // Large
  xl: '(min-width: 1280px) and (max-width: 1535.98px)', // Extra large
  '2xl': '(min-width: 1536px) and (max-width: 1909.98px)',
  '3xl': 'min-width: 1910px',
};

export const isMobileBreakpoints = [
  TailwindBreakpoints.xs,
  TailwindBreakpoints.sm,
  TailwindBreakpoints.md,
  TailwindBreakpoints.lg,
];
