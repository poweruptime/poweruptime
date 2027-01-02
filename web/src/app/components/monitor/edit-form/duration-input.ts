import {ChangeDetectionStrategy, Component, forwardRef, input, signal} from '@angular/core';
import {ControlValueAccessor, NG_VALUE_ACCESSOR} from '@angular/forms';

import {HlmInputImports} from '@spartan-ng/helm/input';
import {HlmSelectImports} from '@spartan-ng/helm/select';

import {injectLabel} from '@app/util';

import {TestIntervalUnits, getTestInterval, getTestIntervalSeconds} from './test-interval';

/** A number of seconds that is entered in the unit that suits best */
@Component({
  template: `
    <div class="flex gap-2" (focusout)="onTouched?.()">
      <input
        class="min-w-0 flex-1"
        #amountInput
        [id]="inputId()"
        [disabled]="isDisabled()"
        [value]="amount() ?? ''"
        (input)="setAmount(amountInput.value)"
        hlmInput
        step="1"
        type="number" />
      <label class="sr-only" [for]="inputId() + '-unit'">{{ unitLabelText() }}</label>
      <hlm-select
        [disabled]="isDisabled()"
        [itemToString]="unitLabel()"
        [value]="unit()"
        (valueChange)="setUnit($any($event))">
        <hlm-select-trigger class="w-32" [buttonId]="inputId() + '-unit'">
          <hlm-select-value />
        </hlm-select-trigger>
        <hlm-select-content *hlmSelectPortal>
          @for (unit of units; track unit) {
            <hlm-select-item [value]="unit">{{ unitLabel()(unit) }}</hlm-select-item>
          }
        </hlm-select-content>
      </hlm-select>
    </div>
  `,
  selector: 'pu-duration-input',
  host: {class: 'block'},
  providers: [
    {provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => DurationInput), multi: true},
  ],
  imports: [HlmInputImports, HlmSelectImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DurationInput implements ControlValueAccessor {
  /** For the `for` of a label */
  readonly inputId = input.required<string>();
  /** Tells screen readers what the unit belongs to */
  readonly unitLabelText = input.required<string>();

  protected readonly units: TestIntervalUnits[] = ['seconds', 'minutes', 'hours', 'days'];
  protected readonly unitLabel = injectLabel((unit: string) => `monitor.edit.units.${unit}`);
  protected readonly amount = signal<number | undefined>(undefined);
  protected readonly unit = signal<TestIntervalUnits>('minutes');
  protected readonly isDisabled = signal(false);
  private onChange?: (value: number | undefined) => void;
  protected onTouched?: () => void;

  protected setAmount(text: string) {
    this.amount.set(text === '' ? undefined : Number(text));
    this.emit();
  }

  protected setUnit(unit: TestIntervalUnits) {
    if (!unit || unit === this.unit()) return;
    this.unit.set(unit);
    this.emit();
  }

  private emit() {
    const amount = this.amount();
    this.onChange?.(amount === undefined ? undefined : getTestIntervalSeconds(amount, this.unit()));
  }

  writeValue(seconds: number | null | undefined): void {
    if (!seconds) {
      this.amount.set(undefined);
      return;
    }
    const {testInterval, testIntervalUnit} = getTestInterval(seconds);
    this.amount.set(testInterval);
    this.unit.set(testIntervalUnit);
  }
  registerOnChange(fn: (value: number | undefined) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(isDisabled: boolean): void {
    this.isDisabled.set(isDisabled);
  }
}
