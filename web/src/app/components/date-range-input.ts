import {ChangeDetectionStrategy, Component, computed, input, model} from '@angular/core';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmDatePickerImports} from '@spartan-ng/helm/date-picker';
import {format, parseISO} from 'date-fns';

import {toBackendDate} from '@app/services/util';

/** Date range as `yyyy-MM-dd` strings, which is what the query parameters contain */
@Component({
  template: `
    <hlm-date-range-picker
      [align]="align()"
      [maxDate]="max"
      [autoCloseOnEndSelection]="true"
      [formatDates]="formatDates"
      [date]="range()"
      (dateChange)="select($event)">
      <hlm-date-picker-trigger>{{ 'general.startEnd' | transloco }}</hlm-date-picker-trigger>
    </hlm-date-range-picker>
  `,
  selector: 'pu-date-range-input',
  host: {class: 'block'},
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslocoPipe, HlmDatePickerImports],
})
export class DateRangeInput {
  readonly start = model.required<string | null | undefined>();
  readonly end = model.required<string | null | undefined>();

  /** Edge of the button that the calendar starts at */
  readonly align = input<'start' | 'end'>('start');

  protected readonly max = new Date();

  protected readonly range = computed<[Date, Date] | undefined>(() => {
    const start = this.start();
    const end = this.end();
    return start && end ? [parseISO(start), parseISO(end)] : undefined;
  });

  protected readonly formatDates = (dates: [Date | null, Date | null]) =>
    dates
      .filter((it) => !!it)
      .map((it) => format(it, 'dd.MM.yyyy'))
      .join(' – ');

  protected select(dates: [Date, Date] | null) {
    this.start.set(dates ? toBackendDate(dates[0]) : null);
    this.end.set(dates ? toBackendDate(dates[1]) : null);
  }
}
