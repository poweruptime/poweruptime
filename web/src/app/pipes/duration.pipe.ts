import {Pipe, PipeTransform} from '@angular/core';

const UNITS = [
  ['d', 86_400],
  ['h', 3_600],
  ['min', 60],
  ['s', 1],
] as const;

/** The two largest units of a duration in milliseconds, for example `2 h 5 min` */
@Pipe({name: 'duration'})
export class DurationPipe implements PipeTransform {
  transform(milliseconds: number): string {
    let seconds = Math.max(Math.round(milliseconds / 1000), 0);
    const first = UNITS.findIndex(([, size]) => seconds >= size);
    if (first === -1) {
      return '0 s';
    }

    const parts: string[] = [];
    // Seconds only matter below one minute
    for (const [unit, size] of UNITS.slice(first, first === 2 ? 3 : first + 2)) {
      const amount = Math.floor(seconds / size);
      seconds -= amount * size;
      if (amount > 0) {
        parts.push(`${amount} ${unit}`);
      }
    }
    return parts.join(' ');
  }
}
