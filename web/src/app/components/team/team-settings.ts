import {ChangeDetectionStrategy, Component, input} from '@angular/core';
import {ReactiveFormsModule, Validators} from '@angular/forms';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmFieldImports} from '@spartan-ng/helm/field';

import {BackendType} from '@app/api';
import {TimezoneInput} from '@app/components';
import {CardSaveFooter, SettingsCard} from '@app/components/settings';
import {AbstractModelEditFormComponent, injectFormChanges, injectIsValid} from '@app/form';
import {GroupedTimezones} from '@app/services';

@Component({
  template: `
    <form id="general-form" #formRef [formGroup]="form" (ngSubmit)="submit()">
      <pu-settings-card
        [title]="'general.timezone' | transloco"
        [description]="'team.timezoneDescription' | transloco"
        icon="bootstrapClock">
        <hlm-field class="max-w-md">
          <label class="sr-only" for="timezone" hlmFieldLabel>
            {{ 'general.timezone' | transloco }}
          </label>
          <pu-timezone-input
            [availableTimezones]="availableTimezones()"
            buttonId="timezone"
            formControlName="timezone" />
        </hlm-field>
        <pu-card-save-footer
          [changed]="changes.isChanged()"
          [disabled]="!isValid()"
          ngProjectAs="[footer]" />
      </pu-settings-card>
    </form>
  `,
  selector: 'pu-team-settings',
  imports: [
    ReactiveFormsModule,
    TranslocoPipe,
    TimezoneInput,
    SettingsCard,
    CardSaveFooter,
    HlmFieldImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeamSettings extends AbstractModelEditFormComponent<
  Pick<BackendType['TeamSettingsResponse'], 'timezone'>,
  Pick<BackendType['TeamSettingsResponse'], 'timezone'>
> {
  override disableInputFocus = true;
  override form = this.fb.nonNullable.group({
    timezone: ['', [Validators.required]],
  });

  protected readonly isValid = injectIsValid(this.form);
  protected readonly changes = injectFormChanges(this.form);

  availableTimezones = input<GroupedTimezones[]>();

  settings = input.required({
    transform: (it: BackendType['TeamSettingsResponse']) => {
      this.changes.sync(it);
      return it;
    },
  });
}
