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
