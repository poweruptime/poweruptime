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
  /**
   * The instant that `endsAt` was calculated from, because a wall time repeated by a clock change can mean two.
   * Ignored once `endsAt` shows another time.
   */
  computedEnd?: string;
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

function startInstant({startsAt, timeZone}: ScheduleValue, stored?: StoredSchedule) {
  return toInstantOrKeep(startsAt, timeZone, stored?.startsAt, stored?.timeZone);
}

export function isComputedEnd({endsAt, computedEnd, timeZone}: ScheduleValue) {
  return !!computedEnd && endsAt === toDateTimeLocal(computedEnd, timeZone);
}

function endInstant(value: ScheduleValue, stored?: StoredSchedule) {
  return value.computedEnd && isComputedEnd(value)
    ? value.computedEnd
    : toInstantOrKeep(value.endsAt, value.timeZone, stored?.endsAt, stored?.timeZone);
}

function resolveStart(value: ScheduleValue, stored?: StoredSchedule): Schedule {
  if (stored?.active) return {startsAt: stored.startsAt};
  if (value.startNow) return {};
  if (!value.startsAt) return {startError: 'startRequired'};
  try {
    return {startsAt: startInstant(value, stored)};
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
    endsAt = endInstant(value, stored);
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

function addMinutes(instant: string, minutes: number) {
  return Temporal.Instant.from(instant).add({minutes}).toString();
}

/** Rounded, only to show it */
export function minutesBetween(start: string, end: string) {
  return Math.round((Date.parse(end) - Date.parse(start)) / 60_000);
}

/**
 * The instant at which maintenance of this duration ends. Active maintenance is extended from its end, everything
 * else lasts that long from its start. Undefined if that time is skipped or repeated by a clock change.
 */
export function endAfter(
  value: ScheduleValue,
  minutes: number,
  stored?: StoredSchedule,
  now = Date.now(),
) {
  const nextMinute = () =>
    Temporal.Instant.fromEpochMilliseconds(now)
      .round({smallestUnit: 'minute', roundingMode: 'ceil'})
      .toString();
  try {
    if (stored?.active) {
      return addMinutes(value.endsAt ? endInstant(value, stored) : nextMinute(), minutes);
    }
    const fromNow = value.startNow || !value.startsAt;
    return addMinutes(fromNow ? nextMinute() : startInstant(value, stored), minutes);
  } catch {
    return undefined;
  }
}

/**
 * The instant to which the end moves together with the start, so that the duration stays the same. Undefined if
 * there is no duration to keep.
 */
export function moveEnd(value: ScheduleValue, previousStart: string, stored?: StoredSchedule) {
  try {
    const previous = Temporal.Instant.from(
      startInstant({...value, startsAt: previousStart}, stored),
    );
    const duration = previous.until(endInstant(value, stored));
    if (duration.sign <= 0) return undefined;
    return Temporal.Instant.from(startInstant(value, stored)).add(duration).toString();
  } catch {
    return undefined;
  }
}

/** The next full hour as a wall time */
export function nextHour(timeZone: string, now = Date.now()) {
  return Temporal.Instant.fromEpochMilliseconds(now)
    .toZonedDateTimeISO(timeZone)
    .round({smallestUnit: 'hour', roundingMode: 'ceil'})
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
