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
    <div [formGroup]="form" hlmFieldGroup>
      <hlm-field>
        <label for="domain" hlmFieldLabel>{{ 'monitor.edit.dns.host' | transloco }}</label>
        <input
          id="domain"
          autocomplete="off"
          formControlName="domain"
          hlmInput
          placeholder="example.com"
          type="text" />
        <p hlmFieldDescription>{{ 'monitor.edit.domain.hint' | transloco }}</p>
        <pu-field-errors pattern="form.validation.domain" />
      </hlm-field>
      <pu-days-left-field [control]="form.controls.validDaysLeft" inputId="validDaysLeft" />
    </div>
  `,
  selector: 'pu-monitor-edit-form-domain-expiry-data',
  imports: [
    ReactiveFormsModule,
    TranslocoPipe,
    DaysLeftField,
    FieldErrors,
    HlmFieldImports,
    HlmInputImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MonitorEditFormDomainExpiryData {
  protected readonly form = inject(MonitorEditFormDataService).domainExpiryDataFormGroup;
}
