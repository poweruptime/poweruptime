import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {FormControl, NonNullableFormBuilder, ReactiveFormsModule, Validators} from '@angular/forms';

import {merge, startWith} from 'rxjs';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmBadgeImports} from '@spartan-ng/helm/badge';
import {HlmFieldImports} from '@spartan-ng/helm/field';
import {HlmSwitchImports} from '@spartan-ng/helm/switch';

import {BackendType, Database} from '@app/api';
import {CardSaveFooter, SettingRow, SettingsCard} from '@app/components/settings';
import {
  arrayItemMaxLength,
  arrayItemMinLength,
  injectFormChanges,
  injectIsValid,
  minLengthArray,
} from '@app/form';
import {InfoStore, InstanceSettingsVersionCheckStore} from '@app/services';

import {ChipInput} from '../chip-input';
import {TableLoadingBar} from '../table-loading-bar';
import {VersionCheckInfo} from './version-check-info';

// i(lucideRefreshCcw)
@Component({
  template: `
    <form id="version-check-form" [formGroup]="form" (ngSubmit)="onSubmit()">
      <pu-settings-card
        [title]="'instanceSettings.versionCheck.title' | transloco"
        [description]="'instanceSettings.versionCheck.description' | transloco"
        icon="lucideRefreshCcw">
        @if (infoStore.version(); as version) {
          <span class="font-mono" action hlmBadge variant="secondary">{{ version }}</span>
        }

        <pu-table-loading-bar class="-mt-5 block" [loading]="isLoading()" />
        <div hlmFieldGroup>
          @if (versionCheckEnabled()) {
            <pu-version-check-info />
          }

          <pu-setting-row
            [label]="'instanceSettings.versionCheck.enable' | transloco"
            [hint]="'instanceSettings.versionCheck.enableHint' | transloco"
            for="versionCheckEnabled">
            <hlm-switch inputId="versionCheckEnabled" formControlName="versionCheckEnabled" />
          </pu-setting-row>

          @if (form.controls.versionCheckEnabled.value) {
            <pu-setting-row
              [label]="'instanceSettings.versionCheck.adminMail.title' | transloco"
              [hint]="'instanceSettings.versionCheck.adminMail.hint' | transloco"
              for="versionCheckAdminMailEnabled">
              <hlm-switch
                inputId="versionCheckAdminMailEnabled"
                formControlName="versionCheckAdminMailEnabled" />
            </pu-setting-row>

            @if (form.controls.versionCheckAdminMailEnabled.value) {
              <pu-setting-row
                [label]="'instanceSettings.versionCheck.adminMail.everyone' | transloco"
                [hint]="'instanceSettings.versionCheck.adminMail.everyoneHint' | transloco"
                for="versionCheckAdminMailSendToEveryone">
                <hlm-switch
                  inputId="versionCheckAdminMailSendToEveryone"
                  formControlName="versionCheckAdminMailSendToEveryone" />
              </pu-setting-row>

              @if (!form.controls.versionCheckAdminMailSendToEveryone.value) {
                <hlm-field class="max-w-md">
                  <label for="version-check-mail-to" hlmFieldLabel>
                    {{ 'instanceSettings.versionCheck.adminMail.to.label' | transloco }}
                  </label>
                  <pu-chip-input
                    [itemValidators]="mailValidators"
                    formControlName="versionCheckAdminMailTo"
                    icon="lucideMail"
                    inputId="version-check-mail-to"
                    placeholder="you@example.com"
                    type="email" />
                  <hlm-field-error>{{ 'form.validation.required' | transloco }}</hlm-field-error>
                </hlm-field>
              }
            }
          }
        </div>
        <pu-card-save-footer
          [changed]="changes.isChanged()"
          [disabled]="!isValid()"
          ngProjectAs="[footer]" />
      </pu-settings-card>
    </form>
  `,
  selector: 'pu-instance-settings-version-check-form',
  imports: [
    ChipInput,
    SettingsCard,
    SettingRow,
    CardSaveFooter,
    VersionCheckInfo,
    TableLoadingBar,
    ReactiveFormsModule,
    TranslocoPipe,
    HlmBadgeImports,
    HlmSwitchImports,
    HlmFieldImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InstanceSettingsVersionCheckForm {
  protected readonly infoStore = inject(InfoStore);

  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly form = this.fb.group({
    versionCheckEnabled: [false, [Validators.required]],
    versionCheckAdminMailEnabled: [false, [Validators.required]],
    versionCheckAdminMailSendToEveryone: [true, [Validators.required]],
    versionCheckAdminMailTo: new FormControl<string[] | null>(null, [
      minLengthArray(Database.MIN_VERSION_CHECK_ADMIN_MAILS),
      Validators.maxLength(Database.MAX_VERSION_CHECK_ADMIN_MAILS),
      arrayItemMinLength(Database.MIN_MAIL_LENGTH),
      arrayItemMaxLength(Database.MAX_MAIL_LENGTH),
    ]),
  });

  protected readonly mailValidators = [
    Validators.email,
    Validators.minLength(Database.MIN_MAIL_LENGTH),
    Validators.maxLength(Database.MAX_MAIL_LENGTH),
  ];

  protected readonly isValid = injectIsValid(this.form);
  protected readonly changes = injectFormChanges(this.form);

  readonly submitSettings = output<BackendType['InstanceSettingVersionCheckDto']>();

  readonly settings = input.required({
    transform: (it: BackendType['InstanceSettingsResponse']) => {
      this.changes.sync({
        ...it,
        versionCheckAdminMailSendToEveryone: !it.versionCheckAdminMailTo,
      });
      return it;
    },
  });

  readonly isLoading = input(false, {transform: booleanAttribute});

  protected readonly versionCheckEnabled = computed(() => this.settings().versionCheckEnabled);

  protected onSubmit() {
    const it = this.form.getRawValue();
    this.submitSettings.emit({
      ...it,
      versionCheckAdminMailTo: it.versionCheckAdminMailSendToEveryone
        ? undefined
        : (it.versionCheckAdminMailTo ?? undefined),
    });
  }

  constructor() {
    this.infoStore.loadVersion();

    inject(InstanceSettingsVersionCheckStore).makeVersionCheck(
      computed(() => ({
        versionCheckEnabled: this.versionCheckEnabled(),
      })),
    );

    const {
      versionCheckEnabled,
      versionCheckAdminMailEnabled,
      versionCheckAdminMailSendToEveryone,
      versionCheckAdminMailTo,
    } = this.form.controls;
    merge(
      versionCheckEnabled.valueChanges,
      versionCheckAdminMailEnabled.valueChanges,
      versionCheckAdminMailSendToEveryone.valueChanges,
    )
      .pipe(takeUntilDestroyed(), startWith(undefined))
      .subscribe(() => {
        // Recipients are only required while they are visible, disabled controls are not checked
        if (
          versionCheckEnabled.value &&
          versionCheckAdminMailEnabled.value &&
          !versionCheckAdminMailSendToEveryone.value
        ) {
          versionCheckAdminMailTo.enable();
        } else {
          versionCheckAdminMailTo.disable();
        }
      });
  }
}
