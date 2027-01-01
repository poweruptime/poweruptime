import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
} from '@angular/core';
import {takeUntilDestroyed, toSignal} from '@angular/core/rxjs-interop';
import {ReactiveFormsModule, Validators} from '@angular/forms';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmFieldImports} from '@spartan-ng/helm/field';
import {HlmInputImports} from '@spartan-ng/helm/input';
import {HlmInputGroupImports} from '@spartan-ng/helm/input-group';
import {HlmSwitchImports} from '@spartan-ng/helm/switch';

import {BackendType, Database} from '@app/api';
import {Choice, ChoiceCards} from '@app/components/choice-cards';
import {SaveBar, SettingRow, SettingsCard} from '@app/components/settings';
import {
  AbstractModelEditFormComponent,
  FieldErrors,
  PasswordShowButton,
  injectFormChanges,
} from '@app/form';
import {ProfileStore} from '@app/services';

/**
 * What happens to the password. The server creates a one-time password for invitations.
 * t(user.access.keep, user.access.keepHint, user.access.invite, user.access.inviteHint, user.access.reinvite,
 * user.access.reinviteHint, user.access.password, user.access.passwordHint)
 */
const choice = (value: 'keep' | 'invite' | 'password', key: string = value): Choice => ({
  value,
  label: `user.access.${key}`,
  hint: `user.access.${key}Hint`,
});

@Component({
  template: `
    <form class="grid gap-6" id="form" #formRef [formGroup]="form" (ngSubmit)="submit()">
      <pu-settings-card
        [title]="'user.person.title' | transloco"
        [description]="'user.person.description' | transloco"
        icon="bootstrapPerson">
        <div class="grid gap-6 sm:grid-cols-2">
          <hlm-field>
            <label for="name" hlmFieldLabel>{{ 'general.name' | transloco }}</label>
            <input id="name" autocomplete="off" formControlName="name" hlmInput type="text" />
            <pu-field-errors />
          </hlm-field>
          <hlm-field>
            <label for="email" hlmFieldLabel>{{ 'general.emailAddress' | transloco }}</label>
            <input
              id="email"
              autocomplete="off"
              formControlName="email"
              hlmInput
              placeholder="you@example.com"
              type="email" />
            <pu-field-errors />
          </hlm-field>
        </div>
      </pu-settings-card>

      <pu-settings-card
        [title]="'user.access.title' | transloco"
        [description]="'user.access.description' | transloco"
        icon="lucideKey">
        <div hlmFieldGroup>
          <pu-choice-cards [choices]="choices()" formControlName="access" />

          @if (access() === 'password') {
            <hlm-field class="max-w-md">
              <label for="password" hlmFieldLabel>{{ 'general.password' | transloco }}</label>
              <div hlmInputGroup>
                <input
                  id="password"
                  [type]="showPasswordButton.type()"
                  autocomplete="new-password"
                  formControlName="password"
                  hlmInputGroupInput />
                <pu-password-show-button
                  #showPasswordButton
                  align="inline-end"
                  hlmInputGroupAddon />
              </div>
              <pu-field-errors />
            </hlm-field>
          }

          @if (!isCreating() && access() !== 'invite') {
            <pu-setting-row
              [label]="'user.edit.forcePasswordChange' | transloco"
              [hint]="'user.edit.forcePasswordChangeHint' | transloco"
              for="forcePasswordChange">
              <hlm-switch inputId="forcePasswordChange" formControlName="forcePasswordChange" />
            </pu-setting-row>
          }
        </div>
      </pu-settings-card>

      <pu-settings-card
        [title]="'general.permissions' | transloco"
        [description]="
          (isOwnAccount() ? 'user.permissions.own' : 'user.permissions.description') | transloco
        "
        icon="bootstrapShieldLock">
        <div hlmFieldGroup>
          <pu-setting-row
            [label]="'general.systemAdmin' | transloco"
            [hint]="'user.permissions.adminHint' | transloco"
            for="isAdmin">
            <hlm-switch inputId="isAdmin" formControlName="isAdmin" />
          </pu-setting-row>
          @if (access() !== 'invite') {
            <pu-setting-row
              [label]="'user.permissions.activated' | transloco"
              [hint]="'user.permissions.activatedHint' | transloco"
              for="activated">
              <hlm-switch inputId="activated" formControlName="activated" />
            </pu-setting-row>
          }
        </div>
      </pu-settings-card>
    </form>
    <pu-save-bar
      [changed]="changes.isChanged()"
      [creating]="isCreating()"
      [saving]="isSaving()"
      [submitText]="
        isCreating()
          ? ((access() === 'invite' ? 'user.create.invite' : 'user.create.create') | transloco)
          : undefined
      "
      (discard)="discard.emit()" />
  `,
  selector: 'pu-user-edit-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    TranslocoPipe,
    FieldErrors,
    ChoiceCards,
    PasswordShowButton,
    SaveBar,
    SettingRow,
    SettingsCard,
    HlmFieldImports,
    HlmInputImports,
    HlmInputGroupImports,
    HlmSwitchImports,
  ],
})
export class UserEditForm extends AbstractModelEditFormComponent<
  BackendType['CreateUserDto'],
  BackendType['UpdateUserDto']
> {
  private readonly profileStore = inject(ProfileStore);

  protected readonly minPasswordLength = Database.MIN_PASSWORD_LENGTH;

  override form = this.fb.nonNullable.group({
    id: [undefined as string | undefined],
    name: [
      '',
      [
        Validators.required,
        Validators.minLength(Database.MIN_NAME_LENGTH),
        Validators.maxLength(Database.MAX_NAME_LENGTH),
      ],
    ],
    email: [
      '',
      [
        Validators.required,
        Validators.email,
        Validators.minLength(Database.MIN_MAIL_LENGTH),
        Validators.maxLength(Database.MAX_MAIL_LENGTH),
      ],
    ],
    access: ['invite' as 'keep' | 'invite' | 'password'],
    password: [
      {value: '', disabled: true},
      [Validators.required, Validators.minLength(Database.MIN_PASSWORD_LENGTH)],
    ],
    forcePasswordChange: [false],
    isAdmin: [false],
    activated: [true],
  });

  protected readonly changes = injectFormChanges(this.form);
  protected readonly access = toSignal(this.form.controls.access.valueChanges, {
    initialValue: this.form.controls.access.value,
  });

  readonly isSaving = input(false, {transform: booleanAttribute});
  readonly user = input(undefined, {
    transform: (it: BackendType['UserResponse'] | undefined) => {
      this.isCreating.set(!it);
      if (it) {
        this.changes.sync({
          id: it.id,
          name: it.name,
          email: it.email,
          access: 'keep',
          forcePasswordChange: it.forcePasswordChange,
          isAdmin: it.role === 'ADMIN',
          activated: it.activated,
        });
        // Nobody should lock themselves out
        if (it.id === this.profileStore.id()) {
          this.form.controls.isAdmin.disable();
          this.form.controls.activated.disable();
        }
      }
      return it;
    },
  });

  protected readonly isOwnAccount = computed(
    () => !!this.user() && this.user()?.id === this.profileStore.id(),
  );
  protected readonly choices = computed(() =>
    this.isCreating()
      ? [choice('invite'), choice('password')]
      : [choice('keep'), choice('invite', 'reinvite'), choice('password')],
  );

  constructor() {
    super();

    this.form.controls.access.valueChanges.pipe(takeUntilDestroyed()).subscribe((access) => {
      const password = this.form.controls.password;
      if (access === 'password') password.enable();
      else password.disable();
    });
  }

  override overrideRawValue(
    value: ReturnType<typeof this.form.getRawValue>,
  ): BackendType['CreateUserDto'] & Partial<BackendType['UpdateUserDto']> {
    const {access, password, isAdmin, ...user} = value;
    return {
      ...user,
      role: isAdmin ? 'ADMIN' : 'USER',
      sendInvitation: access === 'invite',
      password: access === 'password' ? password : undefined,
    };
  }
}
