import {ChangeDetectionStrategy, Component, forwardRef, input} from '@angular/core';
import {NG_VALIDATORS, NG_VALUE_ACCESSOR, ReactiveFormsModule, Validators} from '@angular/forms';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmFieldImports} from '@spartan-ng/helm/field';
import {HlmInputImports} from '@spartan-ng/helm/input';

import {BackendType, Database} from '@app/api';
import {FieldErrors, RowsInput, notBlank} from '@app/form';

/** Names and values that are sent along with a request. t(monitor.edit.headers.nameInvalid) */
@Component({
  template: `
    <div class="grid gap-3" (focusout)="onTouched?.()">
      <span hlmFieldTitle>{{ 'monitor.edit.headers.title' | transloco }}</span>
      @for (row of rows(); track row; let i = $index) {
        <div
          class="grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
          [formGroup]="row">
          <hlm-field>
            <label class="sr-only" [for]="inputId() + i + '-name'" hlmFieldLabel>
              {{ 'monitor.edit.headers.name' | transloco }}
            </label>
            <input
              class="font-mono text-sm"
              [id]="inputId() + i + '-name'"
              [placeholder]="'monitor.edit.headers.name' | transloco"
              autocomplete="off"
              formControlName="name"
              hlmInput
              type="text" />
            <pu-field-errors pattern="monitor.edit.headers.nameInvalid" />
          </hlm-field>
          <hlm-field class="col-start-1 sm:col-start-auto">
            <label class="sr-only" [for]="inputId() + i + '-value'" hlmFieldLabel>
              {{ 'monitor.edit.headers.value' | transloco }}
            </label>
            <input
              class="font-mono text-sm"
              [id]="inputId() + i + '-value'"
              [placeholder]="'monitor.edit.headers.value' | transloco"
              autocomplete="off"
              formControlName="value"
              hlmInput
              type="text" />
            <pu-field-errors />
          </hlm-field>
          @if (!isDisabled()) {
            <button
              class="col-start-2 row-start-1 sm:col-start-3"
              [attr.aria-label]="'monitor.edit.headers.remove' | transloco: {number: i + 1}"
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
          {{ 'monitor.edit.headers.add' | transloco }}
        </button>
      } @else if (rows().length === 0) {
        <span class="text-muted-foreground text-sm">–</span>
      }
    </div>
  `,
  selector: 'pu-http-headers-input',
  host: {class: 'block'},
  providers: [
    {provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HttpHeadersInput), multi: true},
    {provide: NG_VALIDATORS, useExisting: forwardRef(() => HttpHeadersInput), multi: true},
  ],
  imports: [
    ReactiveFormsModule,
    TranslocoPipe,
    NgIcon,
    FieldErrors,
    HlmButtonImports,
    HlmFieldImports,
    HlmInputImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HttpHeadersInput extends RowsInput<BackendType['HttpHeader']> {
  readonly inputId = input('header');
  protected readonly max = Database.MAX_HTTP_HEADERS;

  protected createRow(header?: BackendType['HttpHeader']) {
    return this.fb.group({
      name: [
        header?.name ?? '',
        [
          notBlank,
          Validators.maxLength(Database.MAX_HTTP_HEADER_NAME_LENGTH),
          Validators.pattern(Database.HTTP_HEADER_NAME_REGEX),
        ],
      ],
      value: [
        header?.value ?? '',
        [notBlank, Validators.maxLength(Database.MAX_HTTP_HEADER_VALUE_LENGTH)],
      ],
    });
  }
}
