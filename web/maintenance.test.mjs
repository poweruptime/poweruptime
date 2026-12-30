import {firstValueFrom, of} from 'rxjs';

import assert from 'node:assert/strict';
import test from 'node:test';

import {allPages} from './src/app/pages/home/maintenance/all-pages.ts';
import {
  endAfter,
  formatMinutes,
  formatRelative,
  moveEnd,
  nextHour,
  resolveSchedule,
  toDateTimeLocal,
  toInstant,
  toInstantOrKeep,
} from './src/app/pages/home/maintenance/maintenance-time.ts';

test('Vienna wall times use the selected zone in winter and summer', () => {
  for (const [local, instant] of [
    ['2027-01-15T12:30', '2027-01-15T11:30:00Z'],
    ['2027-07-15T12:30', '2027-07-15T10:30:00Z'],
  ]) {
    assert.equal(toInstant(local, 'Europe/Vienna'), instant);
    assert.equal(toDateTimeLocal(instant, 'Europe/Vienna'), local);
  }
});

test('rejects skipped or ambiguous clock times and unknown time zones', () => {
  assert.throws(() => toInstant('2027-03-28T02:30', 'Europe/Vienna'), RangeError);
  assert.throws(() => toInstant('2027-10-31T02:30', 'Europe/Vienna'), RangeError);
  assert.throws(() => toInstant('2027-01-15T12:30', 'Invalid/Zone'), RangeError);
});

test('keeps stored seconds and repeated clock times unless the field or zone changes', () => {
  const zone = 'Europe/Vienna';
  for (const stored of ['2027-01-15T11:30:59Z', '2027-10-31T00:30:00Z', '2027-10-31T01:30:00Z']) {
    assert.equal(toInstantOrKeep(toDateTimeLocal(stored, zone), zone, stored, zone), stored);
  }
  const stored = '2027-01-15T11:30:59Z';
  assert.equal(toInstantOrKeep('2027-01-15T12:31', zone, stored, zone), '2027-01-15T11:31:00Z');
  assert.equal(toInstantOrKeep('2027-01-15T12:30', 'UTC', stored, zone), '2027-01-15T12:30:00Z');
  assert.equal(toInstantOrKeep('2027-01-15T12:30', zone), '2027-01-15T11:30:00Z');
});

test('loads monitors across page boundaries including the final partial page', async () => {
  const monitors = Array.from({length: 251}, (_, i) => i);
  const items = await firstValueFrom(
    allPages((page) =>
      of({
        data: monitors.slice(page * 100, page * 100 + 100),
        numberOfPages: 3,
      }),
    ),
  );
  assert.deepEqual(items, monitors);
});

const NOW = Date.parse('2027-01-15T10:00:00Z');
const schedule = (value, stored) =>
  resolveSchedule(
    {
      startNow: false,
      startsAt: '2027-01-15T12:00',
      openEnded: false,
      endsAt: '2027-01-15T13:00',
      timeZone: 'Europe/Vienna',
      ...value,
    },
    stored,
    NOW,
  );

test('resolves scheduled, immediate and open-ended maintenance', () => {
  assert.deepEqual(schedule({}), {
    startsAt: '2027-01-15T11:00:00Z',
    endsAt: '2027-01-15T12:00:00Z',
  });
  assert.deepEqual(schedule({startNow: true, startsAt: ''}), {endsAt: '2027-01-15T12:00:00Z'});
  assert.deepEqual(schedule({openEnded: true, endsAt: ''}), {startsAt: '2027-01-15T11:00:00Z'});
});

test('explains what is wrong with a schedule', () => {
  assert.equal(schedule({startsAt: ''}).startError, 'startRequired');
  assert.equal(schedule({startsAt: '2027-03-28T02:30'}).startError, 'invalidTime');
  assert.equal(schedule({endsAt: ''}).endError, 'endRequired');
  assert.equal(schedule({endsAt: '2027-10-31T02:30'}).endError, 'invalidTime');
  assert.equal(schedule({endsAt: '2027-01-15T12:00'}).endError, 'endBeforeStart');
  assert.equal(schedule({startNow: true, endsAt: '2027-01-15T11:00'}).endError, 'endInPast');
});

test('active maintenance keeps its start and can not be shortened', () => {
  const stored = {
    active: true,
    startsAt: '2027-01-15T09:00:30Z',
    endsAt: '2027-01-15T12:00:30Z',
    timeZone: 'Europe/Vienna',
  };
  assert.deepEqual(schedule({startsAt: ''}, stored), {
    startsAt: stored.startsAt,
    endsAt: stored.endsAt,
  });
  assert.equal(schedule({endsAt: '2027-01-15T12:30'}, stored).endError, 'cannotShorten');
  assert.equal(schedule({endsAt: '2027-01-15T14:00'}, stored).endsAt, '2027-01-15T13:00:00Z');
});

const value = (more) => ({
  startNow: false,
  startsAt: '2027-01-15T12:00',
  openEnded: false,
  endsAt: '2027-01-15T14:00',
  timeZone: 'Europe/Vienna',
  ...more,
});

test('moves the end with the start', () => {
  assert.equal(
    moveEnd(value({startsAt: '2027-01-16T22:30'}), '2027-01-15T12:00'),
    '2027-01-16T23:30:00Z',
  );
  // Including the seconds, which the fields do not show
  const stored = {
    active: false,
    startsAt: '2027-01-15T11:00:30Z',
    endsAt: '2027-01-15T13:00:00Z',
    timeZone: 'Europe/Vienna',
  };
  assert.equal(
    moveEnd(value({startsAt: '2027-01-15T12:30'}), '2027-01-15T12:00', stored),
    '2027-01-15T13:29:30Z',
  );
  // Nothing to keep if the end was before the start
  assert.equal(moveEnd(value({endsAt: '2027-01-15T11:00'}), '2027-01-15T12:00'), undefined);
});

test('calculates the end from the duration', () => {
  assert.equal(endAfter(value(), 60), '2027-01-15T12:00:00Z');
  // The clock skips an hour
  assert.equal(endAfter(value({startsAt: '2027-03-28T01:30'}), 60), '2027-03-28T01:30:00Z');
  assert.equal(endAfter(value({startsAt: '2027-03-28T02:30'}), 60), undefined);
  const now = Date.parse('2027-01-15T10:20:30Z');
  assert.equal(endAfter(value({startNow: true}), 60, undefined, now), '2027-01-15T11:21:00Z');
  // Also while the clock repeats an hour
  const repeated = Date.parse('2027-10-31T01:20:30Z');
  assert.equal(endAfter(value({startNow: true}), 60, undefined, repeated), '2027-10-31T02:21:00Z');
});

test('keeps a calculated end in the hour that a clock change repeats', () => {
  const zone = 'Europe/Vienna';
  const startsAt = '2027-10-31T01:30';
  const show = (computedEnd) => ({computedEnd, endsAt: toDateTimeLocal(computedEnd, zone)});

  // Both are shown as 02:30
  for (const [minutes, instant] of [
    [60, '2027-10-31T00:30:00Z'],
    [120, '2027-10-31T01:30:00Z'],
  ]) {
    const end = show(endAfter(value({startsAt}), minutes));
    assert.deepEqual(end, {computedEnd: instant, endsAt: '2027-10-31T02:30'});
    assert.equal(schedule({startsAt, ...end}).endsAt, instant);
    // Moves on from there
    assert.equal(
      moveEnd(value({startsAt: '2027-10-31T01:00', ...end}), startsAt),
      new Date(Date.parse(instant) - 30 * 60_000).toISOString().replace('.000', ''),
    );
  }

  // Active maintenance can be extended through it
  const stored = {
    active: true,
    startsAt: '2027-10-30T22:00:00Z',
    endsAt: '2027-10-31T00:30:00Z',
    timeZone: zone,
  };
  const extended = endAfter(value({endsAt: '2027-10-31T02:30'}), 60, stored);
  assert.equal(extended, '2027-10-31T01:30:00Z');
  assert.equal(endAfter(value(show(extended)), 60, stored), '2027-10-31T02:30:00Z');

  // Any other repeated time is still unclear
  const computedEnd = '2027-10-31T00:30:00Z';
  assert.equal(
    schedule({startsAt, computedEnd, endsAt: '2027-10-31T02:45'}).endError,
    'invalidTime',
  );
});

test('rounds up to the next hour and formats durations', () => {
  assert.equal(nextHour('Europe/Vienna', Date.parse('2027-01-15T10:20:30Z')), '2027-01-15T12:00');
  assert.equal(formatMinutes(90, 'en'), '1 hour 30 minutes');
  assert.equal(formatMinutes(1440, 'de'), '1 Tag');
});

test('describes how far away a time is', () => {
  const relative = (date, locale = 'en') => formatRelative(date, locale, NOW);
  assert.equal(relative('2027-01-15T10:30:00Z'), 'in 30 minutes');
  assert.equal(relative('2027-01-15T10:59:40Z'), 'in 1 hour');
  assert.equal(relative('2027-01-15T09:59:50Z'), 'this minute');
  assert.equal(relative('2027-01-15T08:00:00Z', 'de'), 'vor 2 Stunden');
  assert.equal(relative('2027-01-17T09:00:00Z'), 'in 47 hours');
  assert.equal(relative('2027-01-20T10:00:00Z'), 'in 5 days');
});
