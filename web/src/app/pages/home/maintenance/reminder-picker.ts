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
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmInputGroupImports} from '@spartan-ng/helm/input-group';

import {formatMinutes} from './maintenance-time';

const PRESETS = [5, 15, 30, 60, 1440];
const MAX_MINUTES = 30 * 24 * 60;

/** Its value contains the minutes before the start */
@Component({
  template: `
    <div class="flex flex-wrap gap-2">
      @for (option of options(); track option.minutes) {
        <button
          class="aria-pressed:border-primary/40 aria-pressed:bg-primary/5 dark:aria-pressed:border-primary/60 dark:aria-pressed:bg-primary/20 font-normal aria-pressed:font-medium"
          [attr.aria-pressed]="option.selected"
          [disabled]="isDisabled()"
          (click)="toggle(option.minutes)"
          type="button"
          hlmBtn
          size="sm"
          variant="outline">
          {{ option.label }}
        </button>
      }
    </div>
    <div class="mt-3" hlmInputGroup>
      <input
        id="reminder-custom"
        #custom
        [attr.aria-label]="'maintenance.reminderCustom' | transloco"
        [disabled]="isDisabled()"
        [max]="maxMinutes"
        [placeholder]="'maintenance.reminderCustom' | transloco"
        (keydown.enter)="$event.preventDefault(); add(custom)"
        hlmInputGroupInput
        type="number"
        min="1"
        step="1" />
      <div hlmInputGroupAddon align="inline-end">
        <button
          [disabled]="isDisabled()"
          (click)="add(custom)"
          type="button"
          hlmInputGroupButton
          variant="secondary">
          {{ 'maintenance.reminderAdd' | transloco }}
        </button>
      </div>
    </div>
  `,
  selector: 'pu-reminder-picker',
  providers: [
    {provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => ReminderPicker), multi: true},
  ],
  imports: [TranslocoPipe, HlmButtonImports, HlmInputGroupImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReminderPicker implements ControlValueAccessor {
  readonly locale = input.required<string>();

  protected readonly maxMinutes = MAX_MINUTES;
  protected readonly isDisabled = signal(false);
  private readonly selected = signal<number[]>([]);
  /** Stays listed after it is deselected, so that a misclick can be undone */
  private readonly custom = signal<number[]>([]);
  private onChange?: (minutes: number[]) => void;

  protected readonly options = computed(() =>
    [...new Set([...PRESETS, ...this.custom()])]
      .sort((a, b) => a - b)
      .map((minutes) => ({
        minutes,
        label: formatMinutes(minutes, this.locale()),
        selected: this.selected().includes(minutes),
      })),
  );

  protected toggle(minutes: number) {
    this.update(
      this.selected().includes(minutes)
        ? this.selected().filter((it) => it !== minutes)
        : [...this.selected(), minutes],
    );
  }

  protected add(input: HTMLInputElement) {
    const minutes = input.valueAsNumber;
    if (!input.reportValidity() || !Number.isInteger(minutes)) return;
    input.value = '';
    this.custom.update((custom) => [...custom, minutes]);
    if (!this.selected().includes(minutes)) this.update([...this.selected(), minutes]);
  }

  private update(selected: number[]) {
    this.selected.set(selected);
    this.onChange?.(selected);
  }

  writeValue(minutes: number[]): void {
    this.selected.set(minutes);
    this.custom.set(minutes);
  }
  registerOnChange(fn: (minutes: number[]) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(_: unknown): void {}
  setDisabledState(isDisabled: boolean): void {
    this.isDisabled.set(isDisabled);
  }
}
