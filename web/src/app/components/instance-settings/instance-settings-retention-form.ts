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
  injectFormChanges,
  injectIsValid,
} from '@app/form';

/** Used for the whole instance and for a single team */
// i(bootstrapDatabase)
@Component({
  template: `
    <form id="retention-form" #formRef [formGroup]="form" (ngSubmit)="submit()">
      <pu-settings-card
        [title]="'instanceSettings.retention.title' | transloco"
        [description]="'instanceSettings.retention.description' | transloco"
        icon="bootstrapDatabase">
        <div class="grid gap-6 sm:grid-cols-2">
          <!-- t(instanceSettings.retention.checkResult, instanceSettings.retention.checkResultHint) -->
          <!-- t(instanceSettings.retention.logs, instanceSettings.retention.logsHint) -->
          <!-- t(instanceSettings.retention.failedLogs, instanceSettings.retention.failedLogsHint) -->
          @for (field of fields; track field.name) {
            <hlm-field>
              <label [for]="field.name" hlmFieldLabel>{{ field.label | transloco }}</label>
              <div hlmInputGroup>
                <input
                  [id]="field.name"
                  [formControlName]="field.name"
                  hlmInputGroupInput
                  step="1"
                  type="number" />
                <div hlmInputGroupAddon align="inline-end">{{ 'general.days' | transloco }}</div>
              </div>
              <p hlmFieldDescription>{{ field.hint | transloco }}</p>
              <pu-field-errors />
            </hlm-field>
          }
        </div>
        <pu-card-save-footer
          [changed]="changes.isChanged()"
          [disabled]="!isValid()"
          ngProjectAs="[footer]" />
      </pu-settings-card>
    </form>
  `,
  selector: 'pu-instance-settings-retention-form',
  imports: [
    ReactiveFormsModule,
    TranslocoPipe,
    FieldErrors,
    SettingsCard,
    CardSaveFooter,
    HlmInputGroupImports,
    HlmFieldImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InstanceSettingsRetentionForm extends AbstractModelEditFormComponent<
  BackendType['SettingRetentionDto'],
  BackendType['SettingRetentionDto']
> {
  override disableInputFocus = true;
  override form = this.fb.nonNullable.group({
    checkResultRetentionPeriodInDays: [
      180,
      [
        Validators.required,
        Validators.min(7),
        Validators.max(3650),
        Validators.pattern(Database.INTEGER_REGEX),
      ],
    ],
    checkResultLogRetentionPeriodInDays: [
      30,
      [
        Validators.required,
        Validators.min(3),
        Validators.max(365),
        Validators.pattern(Database.INTEGER_REGEX),
      ],
    ],
    checkResultFailedLogRetentionPeriodInDays: [
      90,
      [
        Validators.required,
        Validators.min(3),
        Validators.max(365),
        Validators.pattern(Database.INTEGER_REGEX),
      ],
    ],
  });

  protected readonly fields = [
    {
      name: 'checkResultRetentionPeriodInDays',
      label: 'instanceSettings.retention.checkResult',
      hint: 'instanceSettings.retention.checkResultHint',
    },
    {
      name: 'checkResultLogRetentionPeriodInDays',
      label: 'instanceSettings.retention.logs',
      hint: 'instanceSettings.retention.logsHint',
    },
    {
      name: 'checkResultFailedLogRetentionPeriodInDays',
      label: 'instanceSettings.retention.failedLogs',
      hint: 'instanceSettings.retention.failedLogsHint',
    },
  ] as const;

  protected readonly isValid = injectIsValid(this.form);
  protected readonly changes = injectFormChanges(this.form);

  settings = input.required({
    transform: (it: BackendType['SettingRetentionDto']) => {
      this.changes.sync(it);
      return it;
    },
  });
}
