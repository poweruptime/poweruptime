import {Temporal} from '@js-temporal/polyfill';

export function toInstant(value: string, timeZone: string) {
  return Temporal.PlainDateTime.from(value)
    .toZonedDateTime(timeZone, {disambiguation: 'reject'})
    .toInstant()
    .toString();
}

/** Keeps the stored instant if the field still shows it, because the field has no seconds or DST offset. */
export function toInstantOrKeep(
  value: string,
  timeZone: string,
  stored?: string,
  storedTimeZone?: string,
) {
  return stored && timeZone === storedTimeZone && value === toDateTimeLocal(stored, storedTimeZone)
    ? stored
    : toInstant(value, timeZone);
}

export function toDateTimeLocal(value: string, timeZone: string) {
  return Temporal.Instant.from(value)
    .toZonedDateTimeISO(timeZone)
    .toPlainDateTime()
    .toString({smallestUnit: 'minute'});
}

const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;

/** The times are wall times in `timeZone`, as in `2027-01-15T12:30`. Empty if nothing is chosen yet. */
export interface ScheduleValue {
  startNow: boolean;
  startsAt: string;
  openEnded: boolean;
  endsAt: string;
  timeZone: string;
}

export interface StoredSchedule {
  active: boolean;
  startsAt: string;
  endsAt?: string;
  timeZone: string;
}

export type ScheduleError =
  | 'startRequired'
  | 'endRequired'
  | 'invalidTime'
  | 'endBeforeStart'
  | 'endInPast'
  | 'cannotShorten';

export interface Schedule {
  /** Undefined if it starts now or has an error */
  startsAt?: string;
  /** Undefined if it is open-ended or has an error */
  endsAt?: string;
  startError?: ScheduleError;
  endError?: ScheduleError;
}

export function resolveSchedule(
  value: ScheduleValue,
  stored?: StoredSchedule,
  now = Date.now(),
): Schedule {
  const start = resolveStart(value, stored);
  const end = resolveEnd(value, start.startsAt, stored, now);
  return {...start, ...end};
}

function resolveStart(value: ScheduleValue, stored?: StoredSchedule): Schedule {
  if (stored?.active) return {startsAt: stored.startsAt};
  if (value.startNow) return {};
  if (!value.startsAt) return {startError: 'startRequired'};
  try {
    return {
      startsAt: toInstantOrKeep(value.startsAt, value.timeZone, stored?.startsAt, stored?.timeZone),
    };
  } catch {
    return {startError: 'invalidTime'};
  }
}

function resolveEnd(
  value: ScheduleValue,
  startsAt: string | undefined,
  stored: StoredSchedule | undefined,
  now: number,
): Schedule {
  if (value.openEnded) return {};
  if (!value.endsAt) return {endError: 'endRequired'};
  let endsAt: string;
  try {
    endsAt = toInstantOrKeep(value.endsAt, value.timeZone, stored?.endsAt, stored?.timeZone);
  } catch {
    return {endError: 'invalidTime'};
  }
  const end = Date.parse(endsAt);
  if (stored?.active && stored.endsAt && end < Date.parse(stored.endsAt)) {
    return {endError: 'cannotShorten'};
  }
  if (startsAt && end <= Date.parse(startsAt)) return {endError: 'endBeforeStart'};
  if (end <= now) return {endError: 'endInPast'};
  return {endsAt};
}

export function addMinutes(value: string, minutes: number, timeZone: string) {
  return toDateTimeLocal(
    Temporal.Instant.from(toInstant(value, timeZone)).add({minutes}).toString(),
    timeZone,
  );
}

export function minutesBetween(start: string, end: string) {
  return Math.round((Date.parse(end) - Date.parse(start)) / 60_000);
}

/** Moves the end together with the start, so that the duration stays the same */
export function moveEnd(oldStart: string, newStart: string, end: string, timeZone: string) {
  try {
    const duration = minutesBetween(toInstant(oldStart, timeZone), toInstant(end, timeZone));
    return duration > 0 ? addMinutes(newStart, duration, timeZone) : end;
  } catch {
    return end;
  }
}

export function currentTime(timeZone: string, roundUpTo: 'minute' | 'hour', now = Date.now()) {
  return Temporal.Instant.fromEpochMilliseconds(now)
    .toZonedDateTimeISO(timeZone)
    .round({smallestUnit: roundUpTo, roundingMode: 'ceil'})
    .toPlainDateTime()
    .toString({smallestUnit: 'minute'});
}

/** For example `1 hour 30 minutes` */
export function formatMinutes(
  minutes: number,
  locale: string,
  unitDisplay: 'long' | 'short' = 'long',
) {
  const format = (value: number, unit: string) =>
    new Intl.NumberFormat(locale, {style: 'unit', unit, unitDisplay}).format(value);
  return (
    [
      [Math.floor(minutes / MINUTES_PER_DAY), 'day'],
      [Math.floor((minutes % MINUTES_PER_DAY) / MINUTES_PER_HOUR), 'hour'],
      [minutes % MINUTES_PER_HOUR, 'minute'],
    ] as const
  )
    .filter(([value]) => value > 0)
    .map(([value, unit]) => format(value, unit))
    .join(' ');
}

/** Shows times of the browser if there is no time zone or the browser does not know it */
export function dateTimeFormat(locale: string, timeZone?: string) {
  const options = {dateStyle: 'medium', timeStyle: 'short', hourCycle: 'h23'} as const;
  try {
    return new Intl.DateTimeFormat(locale, {...options, timeZone});
  } catch {
    return new Intl.DateTimeFormat(locale, options);
  }
}

/** For example `in 2 hours` or `3 days ago` */
export function formatRelative(date: string, locale: string, now = Date.now()) {
  const minutes = Math.round((Date.parse(date) - now) / 60_000);
  const hours = Math.round(minutes / MINUTES_PER_HOUR);
  // `this minute` instead of `in 0 minutes`
  const format = new Intl.RelativeTimeFormat(locale, {numeric: minutes ? 'always' : 'auto'});
  if (Math.abs(minutes) < MINUTES_PER_HOUR) return format.format(minutes, 'minute');
  if (Math.abs(hours) < 48) return format.format(hours, 'hour');
  return format.format(Math.round(minutes / MINUTES_PER_DAY), 'day');
}
