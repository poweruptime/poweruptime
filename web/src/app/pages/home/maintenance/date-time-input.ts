import {
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  input,
  signal,
} from '@angular/core';
import {ControlValueAccessor, NG_VALUE_ACCESSOR} from '@angular/forms';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmDatePickerImports} from '@spartan-ng/helm/date-picker';
import {HlmInputImports} from '@spartan-ng/helm/input';
import {format, parseISO, startOfDay} from 'date-fns';

/** Its value is a wall time without a time zone, as in `2027-01-15T12:30`. Empty until both parts are chosen. */
@Component({
  template: `
    <div class="flex gap-2">
      <hlm-date-picker
        class="min-w-0 flex-1"
        [autoCloseOnSelect]="true"
        [date]="calendarDate()"
        [disabled]="isDisabled()"
        [formatDate]="formatDate()"
        [minDate]="minDate()"
        (dateChange)="setDate($event)"
        align="start">
        <hlm-date-picker-trigger
          class="w-full font-normal"
          [buttonId]="inputId()"
          [forceInvalid]="invalid()">
          {{ 'maintenance.pickDate' | transloco }}
        </hlm-date-picker-trigger>
      </hlm-date-picker>
      <input
        class="w-28 shrink-0 [&::-webkit-calendar-picker-indicator]:hidden"
        [attr.aria-invalid]="invalid() || null"
        [attr.aria-label]="timeLabel()"
        [disabled]="isDisabled()"
        [id]="inputId() + '-time'"
        [value]="time()"
        (blur)="onTouched?.()"
        (input)="setTime($any($event.target).value)"
        hlmInput
        type="time" />
    </div>
  `,
  selector: 'pu-date-time-input',
  providers: [
    {provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => DateTimeInput), multi: true},
  ],
  imports: [TranslocoPipe, HlmDatePickerImports, HlmInputImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DateTimeInput implements ControlValueAccessor {
  readonly inputId = input.required<string>();
  readonly timeLabel = input.required<string>();
  readonly locale = input.required<string>();
  /** The first selectable day, as a wall time or date */
  readonly min = input<string>();
  readonly invalid = input(false);

  private readonly date = signal('');
  protected readonly time = signal('');
  protected readonly isDisabled = signal(false);
  private onChange?: (value: string) => void;
  protected onTouched?: () => void;

  protected readonly calendarDate = computed(() =>
    this.date() ? parseISO(this.date()) : undefined,
  );
  protected readonly minDate = computed(() => {
    const min = this.min();
    return min ? startOfDay(parseISO(min)) : undefined;
  });
  protected readonly formatDate = computed(() => {
    const formatter = new Intl.DateTimeFormat(this.locale(), {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    return (date: Date) => formatter.format(date);
  });

  protected setDate(date: Date | null) {
    this.date.set(date ? format(date, 'yyyy-MM-dd') : '');
    this.emit();
  }

  protected setTime(time: string) {
    this.time.set(time);
    this.emit();
  }

  private emit() {
    this.onChange?.(this.date() && this.time() ? `${this.date()}T${this.time()}` : '');
  }

  writeValue(value: string): void {
    const [date = '', time = ''] = value.split('T');
    this.date.set(date);
    this.time.set(time);
  }
  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(isDisabled: boolean): void {
    this.isDisabled.set(isDisabled);
  }
}
