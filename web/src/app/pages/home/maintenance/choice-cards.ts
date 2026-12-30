import {ChangeDetectionStrategy, Component, forwardRef, input, signal} from '@angular/core';
import {ControlValueAccessor, NG_VALUE_ACCESSOR} from '@angular/forms';

import {TranslocoPipe} from '@jsverse/transloco';

export interface Choice {
  value: string;
  label: string;
  hint: string;
}

/** Radio buttons that explain each option */
@Component({
  template: `
    <div class="grid gap-3" [class.sm:grid-cols-2]="twoColumns()" role="radiogroup">
      @for (choice of choices(); track choice.value) {
        <label
          class="has-checked:border-primary/40 has-checked:bg-primary/5 has-focus-visible:border-ring has-focus-visible:ring-ring/50 hover:bg-muted/50 flex cursor-pointer items-start gap-3 rounded-md border p-3 transition-colors has-focus-visible:ring-3 has-disabled:cursor-not-allowed has-disabled:opacity-50">
          <input
            class="accent-primary mt-0.5 size-4 shrink-0 outline-none"
            [checked]="value() === choice.value"
            [disabled]="isDisabled()"
            [name]="name"
            [value]="choice.value"
            (blur)="onTouched?.()"
            (change)="select(choice.value)"
            type="radio" />
          <span class="grid gap-1">
            <span class="text-sm leading-snug font-medium">{{ choice.label | transloco }}</span>
            <span class="text-muted-foreground text-sm leading-snug">
              {{ choice.hint | transloco }}
            </span>
          </span>
        </label>
      }
    </div>
  `,
  selector: 'pu-choice-cards',
  providers: [
    {provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => ChoiceCards), multi: true},
  ],
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChoiceCards implements ControlValueAccessor {
  private static nextId = 0;

  readonly choices = input.required<readonly Choice[]>();
  readonly twoColumns = input(false);

  protected readonly name = `choice-cards-${ChoiceCards.nextId++}`;
  protected readonly value = signal('');
  protected readonly isDisabled = signal(false);
  private onChange?: (value: string) => void;
  protected onTouched?: () => void;

  protected select(value: string) {
    this.value.set(value);
    this.onChange?.(value);
  }

  writeValue(value: string): void {
    this.value.set(value);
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
