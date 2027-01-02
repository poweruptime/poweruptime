import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {ReactiveFormsModule} from '@angular/forms';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmFieldImports} from '@spartan-ng/helm/field';
import {HlmInputImports} from '@spartan-ng/helm/input';
import {HlmInputGroupImports} from '@spartan-ng/helm/input-group';
import {TranslocoMarkupComponent} from 'dfx-transloco-markup';

import {FieldErrors, PasswordShowButton} from '@app/form';

import {NotificationMethodEditFormDataService} from './notification-method-edit-form-data.service';

@Component({
  template: `
    <div [formGroup]="form" hlmFieldGroup>
      <hlm-field>
        <label for="botToken" hlmFieldLabel>
          {{ 'notificationMethod.edit.telegram.botToken' | transloco }}
        </label>
        <div hlmInputGroup>
          <input
            id="botToken"
            [type]="showTokenButton.type()"
            autocomplete="off"
            formControlName="botToken"
            hlmInputGroupInput />
          <pu-password-show-button #showTokenButton align="inline-end" hlmInputGroupAddon />
        </div>
        <p hlmFieldDescription>
          <transloco
            [params]="{botHelpUrl: 'https://core.telegram.org/bots#how-do-i-create-a-bot'}"
            key="notificationMethod.edit.telegram.botTokenHelp" />
        </p>
        <pu-field-errors pattern="notificationMethod.edit.telegram.botTokenInvalid" />
      </hlm-field>
      <hlm-field class="max-w-md">
        <label for="chatId" hlmFieldLabel>
          {{ 'notificationMethod.edit.telegram.chatId' | transloco }}
        </label>
        <input
          id="chatId"
          autocomplete="off"
          formControlName="chatId"
          hlmInput
          placeholder="-1001234567890"
          type="text" />
        <p hlmFieldDescription>
          {{ 'notificationMethod.edit.telegram.chatIdHelp' | transloco }}
        </p>
        <pu-field-errors pattern="notificationMethod.edit.telegram.chatIdInvalid" />
      </hlm-field>
    </div>
  `,
  selector: 'pu-notification-method-edit-form-telegram-data',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    TranslocoPipe,
    TranslocoMarkupComponent,
    FieldErrors,
    PasswordShowButton,
    HlmFieldImports,
    HlmInputImports,
    HlmInputGroupImports,
  ],
})
export class NotificationMethodEditFormTelegramData {
  protected readonly form = inject(NotificationMethodEditFormDataService).telegramDataFormGroup;
}
