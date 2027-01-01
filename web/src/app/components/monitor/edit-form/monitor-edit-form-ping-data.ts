import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {ReactiveFormsModule} from '@angular/forms';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmFieldImports} from '@spartan-ng/helm/field';
import {HlmInputImports} from '@spartan-ng/helm/input';

import {FieldErrors} from '@app/form';

import {MonitorEditFormDataService} from './monitor-edit-form-data.service';

@Component({
  template: `
    <div class="grid gap-6 sm:grid-cols-[minmax(0,1fr)_9rem]" [formGroup]="pingDataFormGroup">
      <hlm-field>
        <label for="ip" hlmFieldLabel>{{ 'general.ipAddress' | transloco }}</label>
        <input id="ip" formControlName="ip" hlmInput placeholder="1.1.1.1" type="text" />
        <pu-field-errors pattern="form.validation.ipv4" />
      </hlm-field>
      <hlm-field>
        <label for="port" hlmFieldLabel>{{ 'general.port' | transloco }}</label>
        <input id="port" formControlName="port" hlmInput step="1" type="number" />
        <pu-field-errors />
      </hlm-field>
    </div>
  `,
  selector: 'pu-monitor-edit-form-ping-data',
  imports: [ReactiveFormsModule, TranslocoPipe, FieldErrors, HlmInputImports, HlmFieldImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MonitorEditFormPingData {
  protected readonly pingDataFormGroup = inject(MonitorEditFormDataService).pingDataFormGroup;
}
