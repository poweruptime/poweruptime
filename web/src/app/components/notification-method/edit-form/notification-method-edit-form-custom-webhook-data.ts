import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {AbstractControl, ReactiveFormsModule} from '@angular/forms';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmFieldImports} from '@spartan-ng/helm/field';
import {HlmInputImports} from '@spartan-ng/helm/input';
import {HlmInputGroupImports} from '@spartan-ng/helm/input-group';
import {TranslocoMarkupComponent} from 'dfx-transloco-markup';

import {Database} from '@app/api';
import {ChipInput} from '@app/components/chip-input';
import {FieldErrors, PasswordShowButton} from '@app/form';

import {NotificationMethodEditFormDataService} from './notification-method-edit-form-data.service';

/** t(notificationMethod.edit.webhook.headersInvalid) */
@Component({
  template: `
    <div [formGroup]="form" hlmFieldGroup>
      <hlm-field>
        <label for="url" hlmFieldLabel>{{ 'general.url' | transloco }}</label>
        <input
          id="url"
          autocomplete="off"
          formControlName="url"
          hlmInput
          placeholder="https://example.com/webhook"
          type="url" />
        <p hlmFieldDescription>
          <transloco [params]="{docsUrl}" key="notificationMethod.edit.webhook.urlHelp" />
        </p>
        <pu-field-errors pattern="form.validation.url" />
      </hlm-field>
      <hlm-field>
        <label for="secret" hlmFieldLabel>
          {{ 'notificationMethod.edit.webhook.secret' | transloco }}
        </label>
        <div hlmInputGroup>
          <input
            id="secret"
            [type]="showSecretButton.type()"
            autocomplete="off"
            formControlName="secret"
            hlmInputGroupInput />
          <pu-password-show-button #showSecretButton align="inline-end" hlmInputGroupAddon />
        </div>
        <p hlmFieldDescription>{{ 'notificationMethod.edit.webhook.secretHelp' | transloco }}</p>
        <pu-field-errors />
      </hlm-field>
      <div class="grid gap-3">
        <label for="headers" hlmFieldLabel>
          {{ 'notificationMethod.edit.webhook.headers' | transloco }}
        </label>
        <pu-chip-input
          [itemValidators]="headerValidators"
          formControlName="headers"
          inputId="headers"
          placeholder="Authorization: Bearer 1234" />
        <p hlmFieldDescription>{{ 'notificationMethod.edit.webhook.headersHelp' | transloco }}</p>
      </div>
    </div>
  `,
  selector: 'pu-notification-method-edit-form-custom-webhook-data',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    TranslocoPipe,
    TranslocoMarkupComponent,
    ChipInput,
    FieldErrors,
    PasswordShowButton,
    HlmFieldImports,
    HlmInputImports,
    HlmInputGroupImports,
  ],
})
export class NotificationMethodEditFormCustomWebhookData {
  protected readonly form = inject(NotificationMethodEditFormDataService).webhookDataFormGroup;

  protected readonly docsUrl =
    'https://github.com/poweruptime/poweruptime/blob/main/docs/webhook-notifications.md';
  protected readonly headerValidators = [
    ({value}: AbstractControl<string>) =>
      !value || Database.WEBHOOK_HEADER_REGEX.test(value)
        ? null
        : {message: 'notificationMethod.edit.webhook.headersInvalid'},
  ];
}
