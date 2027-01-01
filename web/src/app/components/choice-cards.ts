import {ChangeDetectionStrategy, Component, forwardRef, input, signal} from '@angular/core';
import {ControlValueAccessor, NG_VALUE_ACCESSOR} from '@angular/forms';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmFieldImports} from '@spartan-ng/helm/field';
import {HlmRadioGroupImports} from '@spartan-ng/helm/radio-group';

export interface Choice {
  value: string;
  label: string;
  hint: string;
}

/** Radio buttons that explain each option */
@Component({
  template: `
    <hlm-radio-group
      [attr.aria-labelledby]="labelledby()"
      [class]="twoColumns() ? 'sm:grid-cols-2' : ''"
      [disabled]="isDisabled()"
      [value]="value()"
      (focusout)="onTouched?.()"
      (valueChange)="select($any($event))">
      @for (choice of choices(); track choice.value) {
        <label class="hover:bg-muted/50 cursor-pointer" [for]="id + choice.value" hlmFieldLabel>
          <hlm-field orientation="horizontal">
            <hlm-radio
              class="mt-px"
              [aria-describedby]="id + choice.value + '-hint'"
              [aria-labelledby]="id + choice.value + '-title'"
              [inputId]="id + choice.value"
              [value]="choice.value">
              <hlm-radio-indicator indicator />
            </hlm-radio>
            <hlm-field-content>
              <span [id]="id + choice.value + '-title'" hlmFieldTitle>
                {{ choice.label | transloco }}
              </span>
              <p [id]="id + choice.value + '-hint'" hlmFieldDescription>
                {{ choice.hint | transloco }}
              </p>
            </hlm-field-content>
          </hlm-field>
        </label>
      }
    </hlm-radio-group>
  `,
  selector: 'pu-choice-cards',
  providers: [
    {provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => ChoiceCards), multi: true},
  ],
  imports: [TranslocoPipe, HlmFieldImports, HlmRadioGroupImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChoiceCards implements ControlValueAccessor {
  private static nextId = 0;

  readonly choices = input.required<readonly Choice[]>();
  readonly twoColumns = input(false);
  /** Id of the element that asks the question */
  readonly labelledby = input<string>();

  protected readonly id = `choice-${ChoiceCards.nextId++}-`;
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
