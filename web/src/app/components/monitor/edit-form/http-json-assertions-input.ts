import {ChangeDetectionStrategy, Component, forwardRef} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmFieldImports} from '@spartan-ng/helm/field';
import {HlmInputImports} from '@spartan-ng/helm/input';
import {HlmSelectImports} from '@spartan-ng/helm/select';

import {BackendType, Database} from '@app/api';
import {FieldErrors, RowsInput, notBlank} from '@app/form';
import {injectLabel} from '@app/util';

type Assertion = BackendType['HttpJsonAssertion'];
type Operator = Assertion['operator'];

const operators: Operator[] = [
  'EQUALS',
  'NOT_EQUALS',
  'CONTAINS',
  'GREATER_THAN',
  'LESS_THAN',
  'EXISTS',
];

/** Finds the usual typing mistakes. The server knows the whole syntax. */
function jsonPath({value}: AbstractControl<string>): ValidationErrors | null {
  const count = (character: string) => value.split(character).length;
  const isComplete =
    count('[') === count(']') && count('(') === count(')') && !value.trim().endsWith('.');
  return isComplete ? null : {pattern: true};
}

/** Only numbers can be greater or less than others */
function comparable({value, parent}: AbstractControl<string>): ValidationErrors | null {
  const operator: Operator | undefined = parent?.get('operator')?.value;
  if (operator !== 'GREATER_THAN' && operator !== 'LESS_THAN') return null;
  return /^\s*[+-]?(\d+\.?\d*|\.\d+)\s*$/.test(value) ? null : {pattern: true};
}

/**
 * What has to be at certain places of a JSON answer.
 * t(monitor.edit.json.pathInvalid, monitor.edit.json.numberInvalid)
 */
@Component({
  template: `
    <div class="grid gap-3" (focusout)="onTouched?.()">
      <div class="grid gap-1">
        <span hlmFieldTitle>{{ 'monitor.edit.json.title' | transloco }}</span>
        <p hlmFieldDescription>{{ 'monitor.edit.json.hint' | transloco }}</p>
      </div>
      @for (row of rows(); track row; let i = $index) {
        <div
          class="grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:grid-cols-[minmax(0,1fr)_11rem_minmax(0,1fr)_auto]"
          [formGroup]="row">
          <hlm-field>
            <label class="sr-only" [for]="'json' + i + '-path'" hlmFieldLabel>
              {{ 'monitor.edit.json.path' | transloco }}
            </label>
            <input
              class="font-mono text-sm"
              [id]="'json' + i + '-path'"
              autocomplete="off"
              formControlName="path"
              hlmInput
              placeholder="$.status"
              type="text" />
            <pu-field-errors pattern="monitor.edit.json.pathInvalid" />
          </hlm-field>
          <hlm-field class="col-start-1 sm:col-start-auto">
            <label class="sr-only" [for]="'json' + i + '-operator'" hlmFieldLabel>
              {{ 'monitor.edit.json.operator' | transloco }}
            </label>
            <hlm-select [itemToString]="operatorLabel()" formControlName="operator">
              <hlm-select-trigger class="w-full" [buttonId]="'json' + i + '-operator'">
                <hlm-select-value />
              </hlm-select-trigger>
              <hlm-select-content *hlmSelectPortal>
                @for (operator of operators; track operator) {
                  <hlm-select-item [value]="operator">
                    {{ operatorLabel()(operator) }}
                  </hlm-select-item>
                }
              </hlm-select-content>
            </hlm-select>
          </hlm-field>
          @if (row.value.operator !== 'EXISTS') {
            <hlm-field class="col-start-1 sm:col-start-auto">
              <label class="sr-only" [for]="'json' + i + '-value'" hlmFieldLabel>
                {{ 'monitor.edit.json.value' | transloco }}
              </label>
              <input
                class="font-mono text-sm"
                [id]="'json' + i + '-value'"
                [placeholder]="'monitor.edit.json.value' | transloco"
                autocomplete="off"
                formControlName="value"
                hlmInput
                type="text" />
              <pu-field-errors pattern="monitor.edit.json.numberInvalid" />
            </hlm-field>
          }
          @if (!isDisabled()) {
            <button
              class="col-start-2 row-start-1 sm:col-start-4"
              [attr.aria-label]="'monitor.edit.json.remove' | transloco: {number: i + 1}"
              (click)="remove(i)"
              hlmBtn
              size="icon"
              type="button"
              variant="ghost">
              <ng-icon name="lucideX" />
            </button>
          }
        </div>
      }
      @if (!isDisabled() && rows().length < max) {
        <button class="w-fit" (click)="add()" hlmBtn size="sm" type="button" variant="outline">
          <ng-icon name="bootstrapPlusLg" />
          {{ 'monitor.edit.json.add' | transloco }}
        </button>
      } @else if (rows().length === 0) {
        <span class="text-muted-foreground text-sm">–</span>
      }
    </div>
  `,
  selector: 'pu-http-json-assertions-input',
  host: {class: 'block'},
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => HttpJsonAssertionsInput),
      multi: true,
    },
    {provide: NG_VALIDATORS, useExisting: forwardRef(() => HttpJsonAssertionsInput), multi: true},
  ],
  imports: [
    ReactiveFormsModule,
    TranslocoPipe,
    NgIcon,
    FieldErrors,
    HlmButtonImports,
    HlmFieldImports,
    HlmInputImports,
    HlmSelectImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HttpJsonAssertionsInput extends RowsInput<Assertion> {
  protected readonly max = Database.MAX_JSON_ASSERTIONS;
  protected readonly operators = operators;
  /**
   * t(monitor.edit.json.operators.EQUALS, monitor.edit.json.operators.NOT_EQUALS, monitor.edit.json.operators.CONTAINS,
   * monitor.edit.json.operators.GREATER_THAN, monitor.edit.json.operators.LESS_THAN, monitor.edit.json.operators.EXISTS)
   */
  protected readonly operatorLabel = injectLabel(
    (operator: string) => `monitor.edit.json.operators.${operator}`,
  );

  protected createRow(assertion?: Assertion) {
    const row = this.fb.group({
      path: [
        assertion?.path ?? '',
        [notBlank, Validators.maxLength(Database.MAX_JSON_PATH_LENGTH), jsonPath],
      ],
      operator: [assertion?.operator ?? ('EQUALS' as Operator), [Validators.required]],
      value: [
        assertion?.value ?? '',
        [Validators.maxLength(Database.MAX_JSON_ASSERTION_VALUE_LENGTH), comparable],
      ],
    });
    row.controls.operator.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((operator) => {
        // Nobody sees the value any more
        if (operator === 'EXISTS') row.controls.value.reset('');
        else row.controls.value.updateValueAndValidity();
      });
    return row;
  }
}
