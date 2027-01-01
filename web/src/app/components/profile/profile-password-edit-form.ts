import {ChangeDetectionStrategy, Component, input} from '@angular/core';
import {ReactiveFormsModule, Validators} from '@angular/forms';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmFieldImports} from '@spartan-ng/helm/field';
import {HlmInputGroupImports} from '@spartan-ng/helm/input-group';

import {BackendType, Database} from '@app/api';
import {CardSaveFooter, SettingsCard} from '@app/components/settings';
import {
  AbstractModelEditFormComponent,
  FieldErrors,
  PasswordShowButton,
  injectFormChanges,
  passwordMatchValidator,
} from '@app/form';

@Component({
  template: `
    <form id="password-form" #formRef [formGroup]="form" (ngSubmit)="submit()">
      <pu-settings-card
        [title]="'general.password' | transloco"
        [description]="'profile.password.description' | transloco"
        icon="lucideKey">
        <div class="max-w-md" hlmFieldGroup>
          <hlm-field>
            <label for="oldPassword" hlmFieldLabel>
              {{ 'profile.password.currentPassword' | transloco }}
            </label>
            <div hlmInputGroup>
              <input
                id="oldPassword"
                [type]="oldPasswordShow.type()"
                autocomplete="current-password"
                formControlName="oldPassword"
                hlmInputGroupInput />
              <pu-password-show-button #oldPasswordShow align="inline-end" hlmInputGroupAddon />
            </div>
            <pu-field-errors />
          </hlm-field>
          <ng-container formGroupName="password">
            <hlm-field>
              <label for="newPassword" hlmFieldLabel>{{ 'auth.newPassword' | transloco }}</label>
              <div hlmInputGroup>
                <input
                  id="newPassword"
                  [type]="newPasswordShow.type()"
                  autocomplete="new-password"
                  formControlName="newPassword"
                  hlmInputGroupInput />
                <pu-password-show-button #newPasswordShow align="inline-end" hlmInputGroupAddon />
              </div>
              <pu-field-errors />
            </hlm-field>
            <hlm-field>
              <label for="newPasswordConfirm" hlmFieldLabel>
                {{ 'auth.newPasswordConfirm' | transloco }}
              </label>
              <div hlmInputGroup>
                <input
                  id="newPasswordConfirm"
                  [type]="newPasswordConfirmShow.type()"
                  autocomplete="new-password"
                  formControlName="confirmPassword"
                  hlmInputGroupInput />
                <pu-password-show-button
                  #newPasswordConfirmShow
                  align="inline-end"
                  hlmInputGroupAddon />
              </div>
              <pu-field-errors />
              @if (
                form.controls.password.controls.confirmPassword.touched &&
                form.controls.password.errors?.['mismatch']
              ) {
                <hlm-field-error forceShow>
                  {{ 'form.validation.passwordMismatch' | transloco }}
                </hlm-field-error>
              }
            </hlm-field>
          </ng-container>
        </div>
        <pu-card-save-footer
          [changed]="changes.isChanged()"
          [disabled]="isSaving()"
          [text]="'profile.password.update' | transloco"
          ngProjectAs="[footer]" />
      </pu-settings-card>
    </form>
  `,
  selector: 'pu-profile-password-form',
  imports: [
    SettingsCard,
    CardSaveFooter,
    PasswordShowButton,
    ReactiveFormsModule,
    TranslocoPipe,
    FieldErrors,
    HlmInputGroupImports,
    HlmFieldImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfilePasswordEditForm extends AbstractModelEditFormComponent<
  BackendType['UpdatePasswordDto'],
  BackendType['UpdatePasswordDto']
> {
  override disableInputFocus = true;

  override form = this.fb.nonNullable.group({
    oldPassword: ['', [Validators.required, Validators.minLength(Database.MIN_PASSWORD_LENGTH)]],
    password: this.fb.nonNullable.group(
      {
        newPassword: [
          '',
          [Validators.required, Validators.minLength(Database.MIN_PASSWORD_LENGTH)],
        ],
        confirmPassword: [
          '',
          [Validators.required, Validators.minLength(Database.MIN_PASSWORD_LENGTH)],
        ],
      },
      {validators: passwordMatchValidator},
    ),
  });

  readonly isSaving = input(false);

  protected readonly minLength = Database.MIN_PASSWORD_LENGTH;
  protected readonly changes = injectFormChanges(this.form);

  /** The form keeps its values until the server accepted them */
  override reset() {
    this.form.reset();
    this.changes.markSaved();
  }

  override overrideRawValue(
    it: ReturnType<typeof this.form.getRawValue>,
  ): BackendType['UpdatePasswordDto'] {
    return {
      oldPassword: it.oldPassword,
      newPassword: it.password.newPassword,
    };
  }
}
