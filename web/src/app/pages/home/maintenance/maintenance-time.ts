import {Temporal} from '@js-temporal/polyfill';

export function toInstant(value: string, timeZone: string) {
  return Temporal.PlainDateTime.from(value)
    .toZonedDateTime(timeZone, {disambiguation: 'reject'})
    .toInstant()
    .toString();
}

export function toDateTimeLocal(value: string, timeZone: string) {
  return Temporal.Instant.from(value)
    .toZonedDateTimeISO(timeZone)
    .toPlainDateTime()
    .toString({smallestUnit: 'minute'});
}
