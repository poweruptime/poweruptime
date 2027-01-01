import {ChangeDetectionStrategy, Component, booleanAttribute, inject, input} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {ReactiveFormsModule, Validators} from '@angular/forms';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmFieldImports} from '@spartan-ng/helm/field';
import {HlmInputGroupImports} from '@spartan-ng/helm/input-group';
import {HlmSwitchImports} from '@spartan-ng/helm/switch';

import {BackendType, Database} from '@app/api';
import {CardSaveFooter, SettingRow, SettingsCard} from '@app/components/settings';
import {
  AbstractModelEditFormComponent,
  FieldErrors,
  injectFormChanges,
  injectIsValid,
} from '@app/form';
import {InfoStore} from '@app/services';

import {SupporterBadge} from '../supporter-badge';
import {TableLoadingBar} from '../table-loading-bar';

// i(lucideHeart)
@Component({
  template: `
    <form id="sponsorship-form" #formRef [formGroup]="form" (ngSubmit)="submit()">
      <pu-settings-card
        [title]="'general.sponsorship' | transloco"
        [description]="'instanceSettings.sponsorship.description' | transloco"
        icon="lucideHeart">
        <a
          href="https://github.com/sponsors/Dafnik"
          target="_blank"
          rel="noopener"
          action
          hlmBtn
          size="sm"
          variant="outline">
          <ng-icon class="text-[length:--spacing(4)]" name="bootstrapGithub" />
          GitHub Sponsors
        </a>

        <pu-table-loading-bar class="-mt-5 block" [loading]="isLoading()" />
        <div hlmFieldGroup>
          @if (infoStore.support()?.supportsSince; as supportsSince) {
            <div class="flex flex-wrap items-center justify-between gap-4">
              <p class="text-base font-medium">
                {{ 'instanceSettings.sponsorship.thanks' | transloco }} ❤️
              </p>
              <pu-supporter-badge [supportsSince]="supportsSince" />
            </div>
          }

          <pu-setting-row
            [label]="'instanceSettings.sponsorship.enable' | transloco"
            [hint]="'instanceSettings.sponsorship.enableHint' | transloco"
            for="sponsorshipEnabled">
            <hlm-switch inputId="sponsorshipEnabled" formControlName="enabled" />
          </pu-setting-row>

          @if (form.controls.enabled.value) {
            <hlm-field class="max-w-md">
              <label hlmFieldLabel for="supportLookup">
                {{ 'instanceSettings.sponsorship.githubHandle' | transloco }}
              </label>
              <div hlmInputGroup>
                <input
                  id="supportLookup"
                  autocomplete="off"
                  hlmInputGroupInput
                  formControlName="supportLookup"
                  type="text"
                  placeholder="GitHubUser1234" />
                <div hlmInputGroupAddon>
                  <ng-icon class="text-[length:--spacing(4)]" name="bootstrapGithub" />
                </div>
              </div>
              <pu-field-errors />
            </hlm-field>

            <pu-setting-row
              [label]="'instanceSettings.sponsorship.showBadge' | transloco"
              [hint]="'instanceSettings.sponsorship.showBadgeHint' | transloco"
              for="showSupportBadge">
              <hlm-switch inputId="showSupportBadge" formControlName="showSupportBadge" />
            </pu-setting-row>
          }
        </div>
        <pu-card-save-footer
          [changed]="changes.isChanged()"
          [disabled]="!isValid()"
          ngProjectAs="[footer]" />
      </pu-settings-card>
    </form>
  `,
  selector: 'pu-instance-settings-sponsorship-form',
  imports: [
    SettingsCard,
    SettingRow,
    CardSaveFooter,
    SupporterBadge,
    TableLoadingBar,
    ReactiveFormsModule,
    TranslocoPipe,
    FieldErrors,
    HlmButtonImports,
    NgIcon,
    HlmSwitchImports,
    HlmInputGroupImports,
    HlmFieldImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InstanceSettingsSponsorshipForm extends AbstractModelEditFormComponent<
  BackendType['InstanceSettingSupportDto'],
  BackendType['InstanceSettingSupportDto']
> {
  protected readonly infoStore = inject(InfoStore);

  override disableInputFocus = true;
  override form = this.fb.nonNullable.group({
    enabled: [false],
    supportLookup: [
      {value: null as string | null, disabled: true},
      [
        Validators.required,
        Validators.minLength(Database.MIN_SUPPORT_LOOKUP_LENGTH),
        Validators.maxLength(Database.MAX_SUPPORT_LOOKUP_LENGTH),
      ],
    ],
    showSupportBadge: [false, [Validators.required]],
  });

  settings = input.required({
    transform: (it: BackendType['InstanceSettingsResponse']) => {
      this.changes.sync({
        enabled: !!it.supportLookup,
        supportLookup: it.supportLookup,
        showSupportBadge: it.showSupportBadge,
      });
      return it;
    },
  });

  isLoading = input(false, {transform: booleanAttribute});

  protected readonly isValid = injectIsValid(this.form);
  protected readonly changes = injectFormChanges(this.form);

  constructor() {
    super();
    this.infoStore.loadSupport();

    const {enabled, supportLookup} = this.form.controls;
    enabled.valueChanges.pipe(takeUntilDestroyed()).subscribe((it) => {
      if (it) supportLookup.enable();
      else supportLookup.disable();
    });
  }

  protected override overrideRawValue() {
    const {enabled, supportLookup, showSupportBadge} = this.form.getRawValue();
    return {showSupportBadge, supportLookup: enabled ? supportLookup : undefined};
  }
}
