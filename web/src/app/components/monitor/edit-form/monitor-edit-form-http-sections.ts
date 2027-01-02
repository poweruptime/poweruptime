import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {AbstractControl, ReactiveFormsModule, ValidationErrors} from '@angular/forms';

import {CdkTextareaAutosize} from '@angular/cdk/text-field';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmFieldImports} from '@spartan-ng/helm/field';
import {HlmInputImports} from '@spartan-ng/helm/input';
import {HlmInputGroupImports} from '@spartan-ng/helm/input-group';
import {HlmSelectImports} from '@spartan-ng/helm/select';
import {HlmSwitchImports} from '@spartan-ng/helm/switch';
import {HlmTextareaImports} from '@spartan-ng/helm/textarea';

import {Database, HttpMonitorDataAuthType, HttpMonitorDataMethod} from '@app/api';
import {ChipInput} from '@app/components/chip-input';
import {FormSection, SettingRow} from '@app/components/settings';
import {FieldErrors, PasswordShowButton} from '@app/form';
import {injectLabel} from '@app/util';

import {DaysLeftField} from './days-left-field';
import {HttpHeadersInput} from './http-headers-input';
import {HttpJsonAssertionsInput} from './http-json-assertions-input';
import {MonitorEditFormDataService} from './monitor-edit-form-data.service';
import {MonitorEditFormHttpDomain} from './monitor-edit-form-http-domain';

/**
 * t(monitor.edit.http.statusCodes.pattern, monitor.edit.http.statusCodes.range, monitor.edit.http.statusCodes.order)
 */
function statusCodeRange({value}: AbstractControl<string>): ValidationErrors | null {
  if (!value) return null;
  const error = (key: string) => ({message: `monitor.edit.http.statusCodes.${key}`});
  if (!Database.STATUS_CODE_REGEX.test(value)) return error('pattern');
  const [start, end] = value.split('-').map(Number);
  if (start < 100 || end > 599) return error('range');
  return start > end ? error('order') : null;
}

/** How the request looks, which answers are good and what happens with the certificate */
// i(bootstrapSend)
@Component({
  template: `
    <div class="grid gap-6" [formGroup]="form">
      <pu-form-section
        [title]="'monitor.edit.http.request.title' | transloco"
        [description]="'monitor.edit.http.request.description' | transloco"
        icon="bootstrapSend">
        <div hlmFieldGroup>
          <div class="grid gap-6 sm:grid-cols-2">
            <hlm-field>
              <label for="method" hlmFieldLabel>{{ 'general.method' | transloco }}</label>
              <hlm-select formControlName="method">
                <hlm-select-trigger class="w-full" buttonId="method">
                  <hlm-select-value />
                </hlm-select-trigger>
                <hlm-select-content *hlmSelectPortal>
                  @for (method of methods; track method) {
                    <hlm-select-item [value]="method">{{ method }}</hlm-select-item>
                  }
                </hlm-select-content>
              </hlm-select>
            </hlm-field>
            <hlm-field>
              <label for="contentType" hlmFieldLabel>{{ 'general.contentType' | transloco }}</label>
              <hlm-select formControlName="contentType">
                <hlm-select-trigger class="w-full" buttonId="contentType">
                  <hlm-select-value />
                </hlm-select-trigger>
                <hlm-select-content *hlmSelectPortal>
                  <hlm-select-item value="JSON">JSON</hlm-select-item>
                  <hlm-select-item value="XML">XML</hlm-select-item>
                </hlm-select-content>
              </hlm-select>
            </hlm-field>
          </div>

          <hlm-field>
            <label for="body" hlmFieldLabel>{{ 'general.body' | transloco }}</label>
            <textarea
              class="font-mono text-sm"
              id="body"
              cdkTextareaAutosize
              cdkAutosizeMinRows="3"
              cdkAutosizeMaxRows="16"
              formControlName="body"
              hlmTextarea
              placeholder='{"key": "value"}'></textarea>
          </hlm-field>

          <pu-http-headers-input formControlName="headers" />

          <hlm-field>
            <label for="authType" hlmFieldLabel>
              {{ 'monitor.edit.http.auth.title' | transloco }}
            </label>
            <hlm-select
              [disabled]="form.disabled"
              [itemToString]="authTypeLabel()"
              [value]="authType() ?? 'NONE'"
              (valueChange)="setAuthType($any($event))">
              <hlm-select-trigger class="w-full" buttonId="authType">
                <hlm-select-value />
              </hlm-select-trigger>
              <hlm-select-content *hlmSelectPortal>
                @for (authType of authTypes; track authType) {
                  <hlm-select-item [value]="authType">
                    {{ authTypeLabel()(authType) }}
                  </hlm-select-item>
                }
              </hlm-select-content>
            </hlm-select>
          </hlm-field>
          @if (authType() === 'BASIC') {
            <div class="grid gap-6 sm:grid-cols-2">
              <hlm-field>
                <label for="basicAuthDataUsername" hlmFieldLabel>
                  {{ 'general.username' | transloco }}
                </label>
                <input
                  id="basicAuthDataUsername"
                  autocomplete="off"
                  formControlName="basicAuthDataUsername"
                  hlmInput
                  type="text" />
                <pu-field-errors />
              </hlm-field>
              <hlm-field>
                <label for="basicAuthDataPassword" hlmFieldLabel>
                  {{ 'general.password' | transloco }}
                </label>
                <div hlmInputGroup>
                  <input
                    id="basicAuthDataPassword"
                    [type]="showPasswordButton.type()"
                    autocomplete="off"
                    formControlName="basicAuthDataPassword"
                    hlmInputGroupInput />
                  <pu-password-show-button
                    #showPasswordButton
                    align="inline-end"
                    hlmInputGroupAddon />
                </div>
                <pu-field-errors />
              </hlm-field>
            </div>
          } @else if (authType() === 'BEARER') {
            <hlm-field>
              <label for="bearerToken" hlmFieldLabel>
                {{ 'monitor.edit.http.auth.token' | transloco }}
              </label>
              <div hlmInputGroup>
                <input
                  id="bearerToken"
                  [type]="showTokenButton.type()"
                  autocomplete="off"
                  formControlName="bearerToken"
                  hlmInputGroupInput />
                <pu-password-show-button #showTokenButton align="inline-end" hlmInputGroupAddon />
              </div>
              <p hlmFieldDescription>{{ 'monitor.edit.http.auth.tokenHint' | transloco }}</p>
              <pu-field-errors />
            </hlm-field>
          }
        </div>
      </pu-form-section>

      <pu-form-section
        [title]="'monitor.edit.http.response.title' | transloco"
        [description]="'monitor.edit.http.response.description' | transloco"
        icon="bootstrapCheck2Circle">
        <div hlmFieldGroup>
          <hlm-field>
            <label for="allowedStatusCodeRange" hlmFieldLabel>
              {{ 'monitor.edit.http.statusCodes.title' | transloco }}
            </label>
            <pu-chip-input
              [itemValidators]="[statusCodeRange]"
              [normalize]="normalizeRange"
              [suggestions]="statusCodeRanges"
              formControlName="allowedStatusCodeRanges"
              inputId="allowedStatusCodeRange"
              placeholder="200 - 299" />
            <pu-field-errors />
          </hlm-field>
          <hlm-field>
            <label for="searchTerm" hlmFieldLabel>
              {{ 'monitor.edit.http.searchTerm' | transloco }}
            </label>
            <textarea
              id="searchTerm"
              cdkTextareaAutosize
              cdkAutosizeMinRows="2"
              cdkAutosizeMaxRows="8"
              formControlName="searchTerm"
              hlmTextarea></textarea>
            <p hlmFieldDescription>{{ 'monitor.edit.http.searchTermHint' | transloco }}</p>
          </hlm-field>
          @if (searchTerm()) {
            <pu-setting-row
              [label]="'monitor.edit.http.searchTermInverted' | transloco"
              [hint]="'monitor.edit.http.searchTermInvertedHint' | transloco"
              for="searchTermInverted">
              <hlm-switch inputId="searchTermInverted" formControlName="searchTermInverted" />
            </pu-setting-row>
          }
          <pu-http-json-assertions-input formControlName="jsonAssertions" />
          <hlm-field class="max-w-xs">
            <label for="maxResponseTimeMs" hlmFieldLabel>
              {{ 'monitor.edit.http.maxResponseTime.label' | transloco }}
            </label>
            <div hlmInputGroup>
              <input
                id="maxResponseTimeMs"
                formControlName="maxResponseTimeMs"
                hlmInputGroupInput
                step="1"
                type="number" />
              <div hlmInputGroupAddon align="inline-end">ms</div>
            </div>
            <p hlmFieldDescription>{{ 'monitor.edit.http.maxResponseTime.hint' | transloco }}</p>
            <pu-field-errors />
          </hlm-field>
          <hlm-field class="max-w-xs">
            <label for="maxRedirects" hlmFieldLabel>
              {{ 'monitor.edit.http.maxRedirects.label' | transloco }}
            </label>
            <input
              id="maxRedirects"
              formControlName="maxRedirects"
              hlmInput
              step="1"
              type="number" />
            <p hlmFieldDescription>{{ 'monitor.edit.http.maxRedirects.hint' | transloco }}</p>
            <pu-field-errors />
          </hlm-field>
        </div>
      </pu-form-section>

      <pu-form-section
        [title]="'monitor.edit.http.certificate.title' | transloco"
        [description]="'monitor.edit.http.certificate.description' | transloco"
        icon="bootstrapShieldLock">
        <div hlmFieldGroup>
          <pu-setting-row
            [label]="'monitor.edit.http.certificateExpiry' | transloco"
            [hint]="'monitor.edit.http.certificateExpiryHint' | transloco"
            for="certificateExpiry">
            <hlm-switch inputId="certificateExpiry" formControlName="certificateExpiry" />
          </pu-setting-row>
          @if (certificateExpiry()) {
            <pu-days-left-field
              [control]="form.controls.certificateValidDaysLeft"
              inputId="certificateValidDaysLeft" />
          }
          <pu-setting-row
            [label]="'monitor.edit.http.ignoreTLS' | transloco"
            [hint]="'monitor.edit.http.ignoreTLSHint' | transloco"
            for="ignoreTLS">
            <hlm-switch inputId="ignoreTLS" formControlName="ignoreTLS" />
          </pu-setting-row>
        </div>
      </pu-form-section>

      <pu-monitor-edit-form-http-domain />
    </div>
  `,
  selector: 'pu-monitor-edit-form-http-sections',
  imports: [
    ReactiveFormsModule,
    CdkTextareaAutosize,
    TranslocoPipe,
    ChipInput,
    DaysLeftField,
    FieldErrors,
    FormSection,
    HttpHeadersInput,
    HttpJsonAssertionsInput,
    MonitorEditFormHttpDomain,
    PasswordShowButton,
    SettingRow,
    HlmFieldImports,
    HlmInputImports,
    HlmInputGroupImports,
    HlmSelectImports,
    HlmSwitchImports,
    HlmTextareaImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MonitorEditFormHttpSections {
  protected readonly form = inject(MonitorEditFormDataService).httpDataFormGroup;

  protected readonly methods: HttpMonitorDataMethod[] = [
    'GET',
    'POST',
    'PUT',
    'PATCH',
    'DELETE',
    'HEAD',
    'OPTIONS',
  ];
  protected readonly statusCodeRanges = [
    '100 - 199',
    '200 - 299',
    '300 - 399',
    '400 - 499',
    '500 - 599',
  ];
  protected readonly statusCodeRange = statusCodeRange;
  protected readonly normalizeRange = (value: string) =>
    value.trim().replace(/^(\d{3})\s*-\s*(\d{3})$/, '$1 - $2');

  protected readonly authType = toSignal(this.form.controls.authType.valueChanges, {
    initialValue: this.form.controls.authType.value,
  });
  protected readonly authTypes = ['NONE', 'BASIC', 'BEARER'] as const;
  /** t(monitor.edit.http.auth.NONE, monitor.edit.http.auth.BASIC, monitor.edit.http.auth.BEARER) */
  protected readonly authTypeLabel = injectLabel(
    (type: string) => `monitor.edit.http.auth.${type}`,
  );
  protected readonly searchTerm = toSignal(this.form.controls.searchTerm.valueChanges, {
    initialValue: this.form.controls.searchTerm.value,
  });
  protected readonly certificateExpiry = toSignal(
    this.form.controls.certificateExpiry.valueChanges,
    {initialValue: this.form.controls.certificateExpiry.value},
  );

  protected setAuthType(type: HttpMonitorDataAuthType | 'NONE') {
    const authType = type === 'NONE' ? undefined : type;
    if (authType !== (this.form.controls.authType.value ?? undefined)) {
      this.form.controls.authType.setValue(authType);
    }
  }
}
