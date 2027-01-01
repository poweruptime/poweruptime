import {ChangeDetectionStrategy, Component, input} from '@angular/core';
import {ReactiveFormsModule, Validators} from '@angular/forms';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmFieldImports} from '@spartan-ng/helm/field';
import {HlmInputImports} from '@spartan-ng/helm/input';
import {HlmInputGroupImports} from '@spartan-ng/helm/input-group';

import {BackendType, Database} from '@app/api';
import {CardSaveFooter, SettingsCard} from '@app/components/settings';
import {
  AbstractModelEditFormComponent,
  FieldErrors,
  PasswordShowButton,
  injectFormChanges,
  notEqual,
} from '@app/form';

@Component({
  template: `
    <form id="email-form" #formRef [formGroup]="form" (ngSubmit)="submit()">
      <pu-settings-card
        [title]="'general.emailAddress' | transloco"
        [description]="'profile.email.description' | transloco: {email: email()}"
        icon="lucideMail">
        <div class="max-w-md" hlmFieldGroup>
          <hlm-field>
            <label for="email" hlmFieldLabel>{{ 'profile.email.new' | transloco }}</label>
            <input
              id="email"
              autocomplete="email"
              formControlName="email"
              hlmInput
              placeholder="you@example.com"
              type="email" />
            <pu-field-errors />
            <hlm-field-error validator="notEqual">
              {{ 'profile.email.same' | transloco }}
            </hlm-field-error>
            <pu-field-errors />
          </hlm-field>
          <hlm-field>
            <label for="emailPassword" hlmFieldLabel>
              {{ 'profile.password.currentPassword' | transloco }}
            </label>
            <div hlmInputGroup>
              <input
                id="emailPassword"
                [type]="emailPasswordShow.type()"
                autocomplete="current-password"
                formControlName="password"
                hlmInputGroupInput />
              <pu-password-show-button #emailPasswordShow align="inline-end" hlmInputGroupAddon />
            </div>
            <p hlmFieldDescription>{{ 'profile.email.passwordHint' | transloco }}</p>
            <pu-field-errors />
          </hlm-field>
        </div>
        <pu-card-save-footer
          [changed]="changes.isChanged()"
          [disabled]="isSaving()"
          [text]="'profile.email.requestChange' | transloco"
          ngProjectAs="[footer]" />
      </pu-settings-card>
    </form>
  `,
  selector: 'pu-profile-email-form',
  imports: [
    SettingsCard,
    CardSaveFooter,
    PasswordShowButton,
    HlmInputImports,
    ReactiveFormsModule,
    TranslocoPipe,
    FieldErrors,
    HlmInputGroupImports,
    HlmFieldImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfileEmailEditForm extends AbstractModelEditFormComponent<
  BackendType['UpdateEmailDto'],
  BackendType['UpdateEmailDto']
> {
  override disableInputFocus = true;

  override form = this.fb.nonNullable.group({
    password: ['', [Validators.required, Validators.minLength(Database.MIN_PASSWORD_LENGTH)]],
    email: [
      '',
      [
        Validators.required,
        Validators.email,
        Validators.minLength(Database.MIN_MAIL_LENGTH),
        Validators.maxLength(Database.MAX_MAIL_LENGTH),
      ],
    ],
  });

  readonly isSaving = input(false);

  protected readonly minLength = Database.MIN_PASSWORD_LENGTH;
  protected readonly changes = injectFormChanges(this.form);

  email = input(undefined, {
    transform: (email: string | undefined) => {
      if (!email) {
        return undefined;
      }

      this.form.controls.email.addValidators([notEqual(email)]);

      return email;
    },
  });

  /** The form keeps its values until the server accepted them */
  override reset() {
    this.form.reset();
    this.changes.markSaved();
  }
}
