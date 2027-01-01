import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {ReactiveFormsModule, Validators} from '@angular/forms';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmFieldImports} from '@spartan-ng/helm/field';
import {HlmInputImports} from '@spartan-ng/helm/input';
import {HlmInputGroupImports} from '@spartan-ng/helm/input-group';
import {HlmSelectImports} from '@spartan-ng/helm/select';
import {HlmSwitchImports} from '@spartan-ng/helm/switch';

import {Database} from '@app/api';
import {ChipInput} from '@app/components/chip-input';
import {SettingRow} from '@app/components/settings';
import {FieldErrors, PasswordShowButton} from '@app/form';

import {NotificationMethodEditFormDataService} from './notification-method-edit-form-data.service';

@Component({
  template: `
    <div [formGroup]="emailDataFormGroup" hlmFieldGroup>
      <hlm-field>
        <label for="to" hlmFieldLabel>
          {{ 'notificationMethod.edit.email.recipients' | transloco }}
        </label>
        <pu-chip-input
          [itemValidators]="emailValidators"
          formControlName="to"
          icon="lucideMail"
          inputId="to"
          placeholder="you@example.com"
          type="email" />
        <pu-field-errors />
      </hlm-field>
      <div class="grid items-start gap-6 sm:grid-cols-2">
        <div class="grid gap-3">
          <label for="cc" hlmFieldLabel>CC</label>
          <pu-chip-input
            [itemValidators]="emailValidators"
            formControlName="cc"
            inputId="cc"
            type="email" />
        </div>
        <div class="grid gap-3">
          <label for="bcc" hlmFieldLabel>BCC</label>
          <pu-chip-input
            [itemValidators]="emailValidators"
            formControlName="bcc"
            inputId="bcc"
            type="email" />
        </div>
      </div>

      <div class="grid gap-6 border-t pt-6">
        <div>
          <h3 class="font-medium">{{ 'notificationMethod.edit.email.server' | transloco }}</h3>
          <p hlmFieldDescription>{{ 'notificationMethod.edit.email.serverHint' | transloco }}</p>
        </div>
        <div class="grid gap-6 sm:grid-cols-[minmax(0,1fr)_7rem_14rem]">
          <hlm-field>
            <label for="host" hlmFieldLabel>{{ 'general.host' | transloco }}</label>
            <input
              id="host"
              autocomplete="off"
              formControlName="host"
              hlmInput
              placeholder="smtp.example.com"
              type="text" />
            <pu-field-errors pattern="form.validation.domain" />
          </hlm-field>
          <hlm-field>
            <label for="port" hlmFieldLabel>{{ 'general.port' | transloco }}</label>
            <input id="port" formControlName="port" hlmInput step="1" type="number" />
            <pu-field-errors />
          </hlm-field>
          <hlm-field>
            <label for="security" hlmFieldLabel>
              {{ 'notificationMethod.edit.email.encryption' | transloco }}
            </label>
            <hlm-select [itemToString]="securityLabel" formControlName="security">
              <hlm-select-trigger class="w-full" buttonId="security">
                <hlm-select-value />
              </hlm-select-trigger>
              <hlm-select-content *hlmSelectPortal>
                <hlm-select-item value="NONE_STARTTLS">
                  {{ securityLabel('NONE_STARTTLS') }}
                </hlm-select-item>
                <hlm-select-item value="TLS">{{ securityLabel('TLS') }}</hlm-select-item>
              </hlm-select-content>
            </hlm-select>
          </hlm-field>
        </div>
        <div class="grid gap-6 sm:grid-cols-2">
          <hlm-field>
            <label for="username" hlmFieldLabel>{{ 'general.username' | transloco }}</label>
            <input
              id="username"
              autocomplete="off"
              formControlName="username"
              hlmInput
              type="text" />
            <pu-field-errors />
          </hlm-field>
          <hlm-field>
            <label for="password" hlmFieldLabel>{{ 'general.password' | transloco }}</label>
            <div hlmInputGroup>
              <input
                id="password"
                [type]="showPasswordButton.type()"
                autocomplete="off"
                formControlName="password"
                hlmInputGroupInput />
              <pu-password-show-button #showPasswordButton align="inline-end" hlmInputGroupAddon />
            </div>
            <pu-field-errors />
          </hlm-field>
        </div>
        <pu-setting-row
          [label]="'notificationMethod.edit.email.ignoreTLSErrors' | transloco"
          [hint]="'notificationMethod.edit.email.ignoreTLSErrorsHint' | transloco"
          for="ignoreTLSErrors">
          <hlm-switch inputId="ignoreTLSErrors" formControlName="ignoreTLSErrors" />
        </pu-setting-row>
      </div>
    </div>
  `,
  selector: 'pu-notification-method-edit-form-email-data',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    TranslocoPipe,
    ChipInput,
    FieldErrors,
    PasswordShowButton,
    SettingRow,
    HlmFieldImports,
    HlmInputImports,
    HlmInputGroupImports,
    HlmSelectImports,
    HlmSwitchImports,
  ],
})
export class NotificationMethodEditFormEmailData {
  protected readonly emailDataFormGroup = inject(NotificationMethodEditFormDataService)
    .emailDataFormGroup;

  protected readonly emailValidators = [
    Validators.email,
    Validators.minLength(Database.MIN_MAIL_LENGTH),
    Validators.maxLength(Database.MAX_MAIL_LENGTH),
  ];
  protected readonly securityLabel = (it: string) =>
    it === 'TLS' ? 'TLS (465)' : 'STARTTLS (25, 587)';
}
