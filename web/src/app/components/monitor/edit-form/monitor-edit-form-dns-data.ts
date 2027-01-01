import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {ReactiveFormsModule} from '@angular/forms';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmFieldImports} from '@spartan-ng/helm/field';
import {HlmInputImports} from '@spartan-ng/helm/input';
import {HlmSelectImports} from '@spartan-ng/helm/select';

import {DnsMonitorDataType} from '@app/api';
import {ChipInput} from '@app/components/chip-input';
import {FieldErrors} from '@app/form';

import {MonitorEditFormDataService} from './monitor-edit-form-data.service';

@Component({
  template: `
    <div [formGroup]="dnsDataFormGroup" hlmFieldGroup>
      <div class="grid gap-6 sm:grid-cols-[minmax(0,1fr)_9rem]">
        <hlm-field>
          <label for="host" hlmFieldLabel>{{ 'monitor.edit.dns.host' | transloco }}</label>
          <input id="host" formControlName="host" hlmInput placeholder="example.com" type="text" />
          <pu-field-errors pattern="form.validation.domain" />
        </hlm-field>
        <hlm-field>
          <label for="recordType" hlmFieldLabel>{{ 'monitor.edit.dns.type' | transloco }}</label>
          <hlm-select formControlName="type">
            <hlm-select-trigger class="w-full" buttonId="recordType">
              <hlm-select-value />
            </hlm-select-trigger>
            <hlm-select-content *hlmSelectPortal>
              @for (type of types; track type) {
                <hlm-select-item [value]="type">{{ type }}</hlm-select-item>
              }
            </hlm-select-content>
          </hlm-select>
        </hlm-field>
        <hlm-field>
          <label for="server" hlmFieldLabel>{{ 'monitor.edit.dns.server' | transloco }}</label>
          <input id="server" formControlName="server" hlmInput placeholder="9.9.9.9" type="text" />
          <p hlmFieldDescription>{{ 'monitor.edit.dns.serverHint' | transloco }}</p>
          <pu-field-errors pattern="form.validation.ipv4" />
        </hlm-field>
        <hlm-field>
          <label for="port" hlmFieldLabel>{{ 'general.port' | transloco }}</label>
          <input id="port" formControlName="port" hlmInput step="1" type="number" />
          <pu-field-errors />
        </hlm-field>
      </div>
      <div class="grid gap-2">
        <label for="match" hlmFieldLabel>{{ 'monitor.edit.dns.matches' | transloco }}</label>
        <p hlmFieldDescription>{{ 'monitor.edit.dns.matchesHint' | transloco }}</p>
        <pu-chip-input formControlName="matches" inputId="match" placeholder="93.184.216.34" />
      </div>
    </div>
  `,
  selector: 'pu-monitor-edit-form-dns-data',
  imports: [
    ReactiveFormsModule,
    TranslocoPipe,
    ChipInput,
    FieldErrors,
    HlmFieldImports,
    HlmInputImports,
    HlmSelectImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MonitorEditFormDnsData {
  protected readonly types: DnsMonitorDataType[] = [
    'A',
    'AAAA',
    'CAA',
    'CNAME',
    'MX',
    'NS',
    'PTR',
    'SOA',
    'SRV',
    'TXT',
  ];
  protected readonly dnsDataFormGroup = inject(MonitorEditFormDataService).dnsDataFormGroup;
}
