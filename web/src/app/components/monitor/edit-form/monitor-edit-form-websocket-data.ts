import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {ReactiveFormsModule} from '@angular/forms';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmFieldImports} from '@spartan-ng/helm/field';
import {HlmInputImports} from '@spartan-ng/helm/input';
import {HlmSwitchImports} from '@spartan-ng/helm/switch';

import {SettingRow} from '@app/components/settings';
import {FieldErrors} from '@app/form';

import {HttpHeadersInput} from './http-headers-input';
import {MonitorEditFormDataService} from './monitor-edit-form-data.service';

/** t(monitor.edit.websocket.urlInvalid) */
@Component({
  template: `
    <div [formGroup]="form" hlmFieldGroup>
      <hlm-field>
        <label for="url" hlmFieldLabel>{{ 'general.url' | transloco }}</label>
        <input
          id="url"
          formControlName="url"
          hlmInput
          placeholder="wss://example.com/socket"
          type="url" />
        <pu-field-errors pattern="monitor.edit.websocket.urlInvalid" />
      </hlm-field>
      <pu-http-headers-input formControlName="headers" />
      <pu-setting-row
        [label]="'monitor.edit.http.ignoreTLS' | transloco"
        [hint]="'monitor.edit.server.ignoreTLSHint' | transloco"
        for="ignoreTLS">
        <hlm-switch inputId="ignoreTLS" formControlName="ignoreTLS" />
      </pu-setting-row>
    </div>
  `,
  selector: 'pu-monitor-edit-form-websocket-data',
  imports: [
    ReactiveFormsModule,
    TranslocoPipe,
    FieldErrors,
    HttpHeadersInput,
    SettingRow,
    HlmFieldImports,
    HlmInputImports,
    HlmSwitchImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MonitorEditFormWebSocketData {
  protected readonly form = inject(MonitorEditFormDataService).webSocketDataFormGroup;
}
