import {ChangeDetectionStrategy, Component, input} from '@angular/core';
import {ReactiveFormsModule, Validators} from '@angular/forms';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmFieldImports} from '@spartan-ng/helm/field';
import {HlmSwitchImports} from '@spartan-ng/helm/switch';

import {BackendType} from '@app/api';
import {TimezoneInput} from '@app/components';
import {CardSaveFooter, SettingRow, SettingsCard} from '@app/components/settings';
import {AbstractModelEditFormComponent, injectFormChanges, injectIsValid} from '@app/form';
import {GroupedTimezones} from '@app/services';

@Component({
  template: `
    <form id="general-form" #formRef [formGroup]="form" (ngSubmit)="submit()">
      <pu-settings-card
        [title]="'general.general' | transloco"
        [description]="'instanceSettings.generalDescription' | transloco"
        icon="bootstrapSliders">
        <div hlmFieldGroup>
          <hlm-field class="max-w-md">
            <label for="timezone" hlmFieldLabel>{{ 'general.timezone' | transloco }}</label>
            <pu-timezone-input
              [availableTimezones]="availableTimezones()"
              buttonId="timezone"
              formControlName="timezone" />
          </hlm-field>
          <pu-setting-row
            [label]="'instanceSettings.showNewVersionDialog' | transloco"
            [hint]="'instanceSettings.showNewVersionDialogHint' | transloco"
            for="showNewVersionDialog">
            <hlm-switch inputId="showNewVersionDialog" formControlName="showNewVersionDialog" />
          </pu-setting-row>
          <pu-setting-row
            [label]="'instanceSettings.trustOAuthProviderMFA' | transloco"
            [hint]="'instanceSettings.trustOAuthProviderMFAHint' | transloco"
            for="trustOAuthProviderMFA">
            <hlm-switch inputId="trustOAuthProviderMFA" formControlName="trustOAuthProviderMFA" />
          </pu-setting-row>
        </div>
        <pu-card-save-footer
          [changed]="changes.isChanged()"
          [disabled]="!isValid()"
          ngProjectAs="[footer]" />
      </pu-settings-card>
    </form>
  `,
  selector: 'pu-instance-settings-general-form',
  imports: [
    ReactiveFormsModule,
    TranslocoPipe,
    TimezoneInput,
    SettingsCard,
    SettingRow,
    CardSaveFooter,
    HlmFieldImports,
    HlmSwitchImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InstanceSettingsGeneralForm extends AbstractModelEditFormComponent<
  BackendType['InstanceSettingsResponse'],
  BackendType['InstanceSettingsResponse']
> {
  override disableInputFocus = true;
  override form = this.fb.nonNullable.group({
    timezone: ['', [Validators.required]],
    showNewVersionDialog: [true, [Validators.required]],
    trustOAuthProviderMFA: [true, [Validators.required]],
  });

  protected readonly isValid = injectIsValid(this.form);
  protected readonly changes = injectFormChanges(this.form);

  availableTimezones = input<GroupedTimezones[]>();

  settings = input.required({
    transform: (it: BackendType['InstanceSettingsResponse']) => {
      this.changes.sync(it);
      return it;
    },
  });
}
