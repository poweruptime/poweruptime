import {ChangeDetectionStrategy, Component, input} from '@angular/core';
import {FormControl, ReactiveFormsModule} from '@angular/forms';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmFieldImports} from '@spartan-ng/helm/field';
import {HlmInputGroupImports} from '@spartan-ng/helm/input-group';

import {FieldErrors} from '@app/form';

/** How long before a certificate or a domain expires the monitor should warn */
@Component({
  template: `
    <hlm-field class="max-w-xs">
      <label [for]="inputId()" hlmFieldLabel>
        {{ 'monitor.edit.ssl.validDaysLeft' | transloco }}
      </label>
      <div hlmInputGroup>
        <input
          [id]="inputId()"
          [formControl]="control()"
          hlmInputGroupInput
          step="1"
          type="number" />
        <div hlmInputGroupAddon align="inline-end">{{ 'general.days' | transloco }}</div>
      </div>
      <p hlmFieldDescription>{{ 'monitor.edit.ssl.validDaysLeftHint' | transloco }}</p>
      <pu-field-errors />
    </hlm-field>
  `,
  selector: 'pu-days-left-field',
  host: {class: 'block'},
  imports: [ReactiveFormsModule, TranslocoPipe, FieldErrors, HlmFieldImports, HlmInputGroupImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DaysLeftField {
  readonly inputId = input.required<string>();
  readonly control = input.required<FormControl<number | undefined>>();
}
