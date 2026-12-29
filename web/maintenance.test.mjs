import {firstValueFrom, of} from 'rxjs';

import assert from 'node:assert/strict';
import test from 'node:test';

import {allPages} from './src/app/pages/home/maintenance/all-pages.ts';
import {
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
