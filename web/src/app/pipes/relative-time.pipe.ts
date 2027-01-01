import {DatePipe} from '@angular/common';
import {Component, Pipe, PipeTransform, inject, input} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';

import {map, timer} from 'rxjs';

import {TranslocoService} from '@jsverse/transloco';
import {HlmTooltipImports} from '@spartan-ng/helm/tooltip';
import {formatDistanceStrict} from 'date-fns';
import {de} from 'date-fns/locale/de';

@Pipe({
  name: 'relativeTime',
  standalone: true,
  pure: true,
})
export class RelativeTimePipe implements PipeTransform {
  private readonly translocoService = inject(TranslocoService);

  transform(value: string | Date | number | undefined, currentDate = new Date()) {
    if (!value) {
      return value;
    }
    return formatDistanceStrict(value, currentDate, {
      addSuffix: true,
      locale: this.translocoService.getActiveLang() === 'de' ? de : undefined,
    });
  }
}

@Component({
  template: `
    <span [hlmTooltip]="value() | date: format()" [class]="_class()">
      {{ value() | relativeTime: currentDate() }}
    </span>
  `,
  selector: 'pu-relative-time',
  standalone: true,
  imports: [RelativeTimePipe, DatePipe, HlmTooltipImports],
})
export class RelativeTimeWithTooltip {
  currentDate = toSignal(timer(0, 30000).pipe(map(() => new Date())), {initialValue: new Date()});

  value = input.required<string | Date | number | undefined>();
  format = input.required<string>();
  _class = input<string>(undefined, {alias: 'class'});
}
