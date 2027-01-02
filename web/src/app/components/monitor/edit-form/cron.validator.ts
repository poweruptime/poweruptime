import {AbstractControl, ValidationErrors} from '@angular/forms';

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

/** Minute, hour, day of month, month and day of week */
const FIELDS: {min: number; max: number; names?: string[]; special?: RegExp}[] = [
  {min: 0, max: 59},
  {min: 0, max: 23},
  {min: 1, max: 31, special: /^(\?|L(-\d+)?W?|\d+W)$/},
  {min: 1, max: 12, names: MONTHS},
  {min: 0, max: 7, names: WEEKDAYS, special: /^(\?|\w+L|\w+#[1-5])$/},
];

function isField(text: string, {min, max, names, special}: (typeof FIELDS)[number]): boolean {
  if (special?.test(text)) return true;
  const toNumber = (value: string) => {
    const name = names?.indexOf(value) ?? -1;
    if (name >= 0) return name + min;
    return /^\d+$/.test(value) ? Number(value) : NaN;
  };
  return text.split(',').every((part) => {
    const [range, step, ...rest] = part.split('/');
    if (rest.length > 0 || (step !== undefined && !/^[1-9]\d*$/.test(step))) return false;
    if (range === '*') return true;
    const ends = range.split('-').map(toNumber);
    return (
      ends.length <= 2 &&
      ends.every((it) => it >= min && it <= max) &&
      ends[0] <= ends[ends.length - 1]
    );
  });
}

/** Accepts what the server accepts, apart from rarely used combinations. An empty one is fine. */
export function cron({value}: AbstractControl<string | null | undefined>): ValidationErrors | null {
  const text = value?.trim().toUpperCase();
  if (!text) return null;
  const fields = text.split(/\s+/);
  const isCron =
    fields.length === FIELDS.length && fields.every((field, i) => isField(field, FIELDS[i]));
  return isCron ? null : {pattern: true};
}
