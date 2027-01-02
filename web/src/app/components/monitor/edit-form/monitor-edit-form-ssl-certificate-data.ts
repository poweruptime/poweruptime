import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {ReactiveFormsModule} from '@angular/forms';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmFieldImports} from '@spartan-ng/helm/field';
import {HlmInputImports} from '@spartan-ng/helm/input';

import {FieldErrors} from '@app/form';

import {DaysLeftField} from './days-left-field';
import {MonitorEditFormDataService} from './monitor-edit-form-data.service';

@Component({
  template: `
    <div [formGroup]="sslCertificateDataFormGroup" hlmFieldGroup>
      <hlm-field>
        <label for="url" hlmFieldLabel>{{ 'general.url' | transloco }}</label>
        <input
          id="url"
          formControlName="url"
          hlmInput
          placeholder="https://example.com"
          type="url" />
        <pu-field-errors pattern="form.validation.url" />
      </hlm-field>
      <pu-days-left-field
        [control]="sslCertificateDataFormGroup.controls.validDaysLeft"
        inputId="validDaysLeft" />
    </div>
  `,
  selector: 'pu-monitor-edit-form-ssl-certificate-data',
  imports: [
    ReactiveFormsModule,
    TranslocoPipe,
    DaysLeftField,
    FieldErrors,
    HlmInputImports,
    HlmFieldImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MonitorEditFormSSLCertificateData {
  protected readonly sslCertificateDataFormGroup = inject(MonitorEditFormDataService)
    .sslCertificateDataFormGroup;
}
