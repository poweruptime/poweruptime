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

import {Database, HttpMonitorDataMethod} from '@app/api';
import {ChipInput} from '@app/components/chip-input';
import {FormSection, SettingRow} from '@app/components/settings';
import {FieldErrors, PasswordShowButton} from '@app/form';

import {MonitorEditFormDataService} from './monitor-edit-form-data.service';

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

          <pu-setting-row
            [label]="'monitor.edit.http.basicAuth' | transloco"
            [hint]="'monitor.edit.http.basicAuthHint' | transloco"
            for="basicAuth">
            <hlm-switch
              [checked]="authType() === 'BASIC_AUTH'"
              [disabled]="form.disabled"
              (checkedChange)="setBasicAuth($event)"
              inputId="basicAuth" />
          </pu-setting-row>
          @if (authType() === 'BASIC_AUTH') {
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
            <hlm-field class="max-w-xs">
              <label for="certificateValidDaysLeft" hlmFieldLabel>
                {{ 'monitor.edit.ssl.validDaysLeft' | transloco }}
              </label>
              <div hlmInputGroup>
                <input
                  id="certificateValidDaysLeft"
                  formControlName="certificateValidDaysLeft"
                  hlmInputGroupInput
                  step="1"
                  type="number" />
                <div hlmInputGroupAddon align="inline-end">{{ 'general.days' | transloco }}</div>
              </div>
              <p hlmFieldDescription>{{ 'monitor.edit.ssl.validDaysLeftHint' | transloco }}</p>
              <pu-field-errors />
            </hlm-field>
          }
          <pu-setting-row
            [label]="'monitor.edit.http.ignoreTLS' | transloco"
            [hint]="'monitor.edit.http.ignoreTLSHint' | transloco"
            for="ignoreTLS">
            <hlm-switch inputId="ignoreTLS" formControlName="ignoreTLS" />
          </pu-setting-row>
        </div>
      </pu-form-section>
    </div>
  `,
  selector: 'pu-monitor-edit-form-http-sections',
  imports: [
    ReactiveFormsModule,
    CdkTextareaAutosize,
    TranslocoPipe,
    ChipInput,
    FieldErrors,
    FormSection,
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
  protected readonly certificateExpiry = toSignal(
    this.form.controls.certificateExpiry.valueChanges,
    {initialValue: this.form.controls.certificateExpiry.value},
  );

  protected setBasicAuth(isOn: boolean) {
    this.form.controls.authType.setValue(isOn ? 'BASIC_AUTH' : undefined);
  }
}
