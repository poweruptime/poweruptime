import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {ReactiveFormsModule} from '@angular/forms';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmFieldImports} from '@spartan-ng/helm/field';
import {HlmInputImports} from '@spartan-ng/helm/input';
import {HlmInputGroupImports} from '@spartan-ng/helm/input-group';

import {FieldErrors} from '@app/form';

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
      <hlm-field class="max-w-xs">
        <label for="validDaysLeft" hlmFieldLabel>
          {{ 'monitor.edit.ssl.validDaysLeft' | transloco }}
        </label>
        <div hlmInputGroup>
          <input
            id="validDaysLeft"
            formControlName="validDaysLeft"
            hlmInputGroupInput
            step="1"
            type="number" />
          <div hlmInputGroupAddon align="inline-end">{{ 'general.days' | transloco }}</div>
        </div>
        <p hlmFieldDescription>{{ 'monitor.edit.ssl.validDaysLeftHint' | transloco }}</p>
        <pu-field-errors />
      </hlm-field>
    </div>
  `,
  selector: 'pu-monitor-edit-form-ssl-certificate-data',
  imports: [
    ReactiveFormsModule,
    TranslocoPipe,
    FieldErrors,
    HlmInputImports,
    HlmInputGroupImports,
    HlmFieldImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MonitorEditFormSSLCertificateData {
  protected readonly sslCertificateDataFormGroup = inject(MonitorEditFormDataService)
    .sslCertificateDataFormGroup;
}
