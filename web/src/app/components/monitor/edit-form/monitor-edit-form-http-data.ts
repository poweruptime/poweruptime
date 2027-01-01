import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {ReactiveFormsModule} from '@angular/forms';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmFieldImports} from '@spartan-ng/helm/field';
import {HlmInputImports} from '@spartan-ng/helm/input';

import {FieldErrors} from '@app/form';

import {MonitorEditFormDataService} from './monitor-edit-form-data.service';

/** The rest of it has its own sections, see `MonitorEditFormHttpSections` */
@Component({
  template: `
    <hlm-field [formGroup]="httpDataFormGroup">
      <label for="url" hlmFieldLabel>{{ 'general.url' | transloco }}</label>
      <input id="url" formControlName="url" hlmInput placeholder="https://example.com" type="url" />
      <pu-field-errors pattern="form.validation.url" />
    </hlm-field>
  `,
  selector: 'pu-monitor-edit-form-http-data',
  imports: [ReactiveFormsModule, TranslocoPipe, FieldErrors, HlmFieldImports, HlmInputImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MonitorEditFormHttpData {
  protected readonly httpDataFormGroup = inject(MonitorEditFormDataService).httpDataFormGroup;
}
