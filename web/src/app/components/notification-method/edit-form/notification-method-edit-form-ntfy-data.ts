import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {ReactiveFormsModule} from '@angular/forms';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmFieldImports} from '@spartan-ng/helm/field';
import {HlmInputImports} from '@spartan-ng/helm/input';
import {HlmInputGroupImports} from '@spartan-ng/helm/input-group';

import {FieldErrors, PasswordShowButton} from '@app/form';

import {NotificationMethodEditFormDataService} from './notification-method-edit-form-data.service';

@Component({
  template: `
    <div [formGroup]="form" hlmFieldGroup>
      <div class="grid items-start gap-6 sm:grid-cols-2">
        <hlm-field>
          <label for="serverUrl" hlmFieldLabel>
            {{ 'notificationMethod.edit.ntfy.serverUrl' | transloco }}
          </label>
          <input
            id="serverUrl"
            autocomplete="off"
            formControlName="serverUrl"
            hlmInput
            placeholder="https://ntfy.sh"
            type="url" />
          <pu-field-errors pattern="form.validation.url" />
        </hlm-field>
        <hlm-field>
          <label for="topic" hlmFieldLabel>
            {{ 'notificationMethod.edit.ntfy.topic' | transloco }}
          </label>
          <input id="topic" autocomplete="off" formControlName="topic" hlmInput type="text" />
          <p hlmFieldDescription>{{ 'notificationMethod.edit.ntfy.topicHelp' | transloco }}</p>
          <pu-field-errors pattern="notificationMethod.edit.ntfy.topicInvalid" />
        </hlm-field>
      </div>
      <hlm-field>
        <label for="accessToken" hlmFieldLabel>
          {{ 'notificationMethod.edit.ntfy.accessToken' | transloco }}
        </label>
        <div hlmInputGroup>
          <input
            id="accessToken"
            [type]="showTokenButton.type()"
            autocomplete="off"
            formControlName="accessToken"
            hlmInputGroupInput />
          <pu-password-show-button #showTokenButton align="inline-end" hlmInputGroupAddon />
        </div>
        <p hlmFieldDescription>{{ 'notificationMethod.edit.ntfy.accessTokenHelp' | transloco }}</p>
        <pu-field-errors />
      </hlm-field>
    </div>
  `,
  selector: 'pu-notification-method-edit-form-ntfy-data',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    TranslocoPipe,
    FieldErrors,
    PasswordShowButton,
    HlmFieldImports,
    HlmInputImports,
    HlmInputGroupImports,
  ],
})
export class NotificationMethodEditFormNtfyData {
  protected readonly form = inject(NotificationMethodEditFormDataService).ntfyDataFormGroup;
}
