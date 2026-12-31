import {Pipe, PipeTransform} from '@angular/core';

// One color per 10% of uptime. Only days from 90% are green, everything below had an outage of hours.
const colors = [
  'oklch(0.505 0.213 27.518)',
  'oklch(0.577 0.245 27.325)',
  'oklch(0.637 0.237 25.331)',
  'oklch(0.646 0.222 41.116)',
  'oklch(0.705 0.213 47.604)',
  'oklch(0.75 0.183 55.934)',
  'oklch(0.769 0.188 70.08)',
  'oklch(0.828 0.189 84.429)',
  'oklch(0.852 0.199 91.936)',
  'oklch(0.596 0.145 163.225)',
  'oklch(0.508 0.118 165.612)',
];

@Pipe({
  name: 'heatmapDotBackground',
  standalone: true,
  pure: true,
})
export class HeatmapDotBackgroundPipe implements PipeTransform {
  transform(value: number) {
    return colors[value];
  }
}

@Pipe({
  name: 'heatmapDotNumber',
  standalone: true,
  pure: true,
})
export class HeatmapDotNumberPipe implements PipeTransform {
  transform(value: string | number): number {
    if (typeof value === 'string') {
      value = Number(value.replace(',', '.').replace('%', ''));
    }
    if (value === 100) {
      return 10;
    }
    if (value < 10) {
      return 0;
    }
    return Number(value.toString()[0]);
  }
}
