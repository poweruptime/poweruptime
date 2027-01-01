import {ChangeDetectionStrategy, Component, input} from '@angular/core';
import {ReactiveFormsModule, Validators} from '@angular/forms';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmFieldImports} from '@spartan-ng/helm/field';
import {HlmSwitchImports} from '@spartan-ng/helm/switch';

import {BackendType} from '@app/api';
import {CardSaveFooter, SettingRow, SettingsCard} from '@app/components/settings';
import {AbstractModelEditFormComponent, injectFormChanges} from '@app/form';

// i(bootstrapShield)
@Component({
  template: `
    <form id="permissions-form" #formRef [formGroup]="form" (ngSubmit)="submit()">
      <pu-settings-card
        [title]="'general.permissions' | transloco"
        [description]="'instanceSettings.permissions.description' | transloco"
        icon="bootstrapShield">
        <div hlmFieldGroup>
          <pu-setting-row
            [label]="'instanceSettings.permissions.allowUsersToCreateTeams' | transloco"
            [hint]="'instanceSettings.permissions.allowUsersToCreateTeamsHint' | transloco"
            for="isUserAllowedToCreateTeams">
            <hlm-switch
              inputId="isUserAllowedToCreateTeams"
              formControlName="isUserAllowedToCreateTeams" />
          </pu-setting-row>
          <pu-setting-row
            [label]="'instanceSettings.permissions.allowUsersToCreateApiTokens' | transloco"
            [hint]="'instanceSettings.permissions.allowUsersToCreateApiTokensHint' | transloco"
            for="isUserAllowedToCreateApiTokens">
            <hlm-switch
              inputId="isUserAllowedToCreateApiTokens"
              formControlName="isUserAllowedToCreateApiTokens" />
          </pu-setting-row>
        </div>
        <pu-card-save-footer [changed]="changes.isChanged()" ngProjectAs="[footer]" />
      </pu-settings-card>
    </form>
  `,
  selector: 'pu-instance-settings-permissions-form',
  imports: [
    ReactiveFormsModule,
    TranslocoPipe,
    SettingsCard,
    SettingRow,
    CardSaveFooter,
    HlmFieldImports,
    HlmSwitchImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InstanceSettingsPermissionsForm extends AbstractModelEditFormComponent<
  BackendType['InstanceSettingsResponse'],
  BackendType['InstanceSettingsResponse']
> {
  override disableInputFocus = true;
  override form = this.fb.nonNullable.group({
    isUserAllowedToCreateTeams: [false, [Validators.required]],
    isUserAllowedToCreateApiTokens: [false, [Validators.required]],
  });

  protected readonly changes = injectFormChanges(this.form);

  settings = input.required({
    transform: (it: BackendType['InstanceSettingsResponse']) => {
      this.changes.sync(it);
      return it;
    },
  });
}
