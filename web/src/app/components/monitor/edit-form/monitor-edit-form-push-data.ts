import {ChangeDetectionStrategy, Component, computed, inject} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {ReactiveFormsModule} from '@angular/forms';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmFieldImports} from '@spartan-ng/helm/field';
import {HlmInputImports} from '@spartan-ng/helm/input';
import {HlmInputGroupImports} from '@spartan-ng/helm/input-group';

import {CopyIconButton} from '@app/components';
import {FieldErrors} from '@app/form';

import {DurationInput} from './duration-input';
import {MonitorEditFormDataService} from './monitor-edit-form-data.service';

/** t(monitor.edit.push.cronInvalid) */
@Component({
  template: `
    <div [formGroup]="form" hlmFieldGroup>
      <hlm-field>
        <label for="pushUrl" hlmFieldLabel>{{ 'monitor.edit.pushUrl' | transloco }}</label>
        <div hlmInputGroup>
          <input
            class="font-mono text-xs"
            id="pushUrl"
            [value]="pushUrl()"
            hlmInputGroupInput
            readonly
            type="url" />
          <div hlmInputGroupAddon align="inline-end">
            <pu-copy-icon-button [content]="pushUrl()" />
          </div>
        </div>
        <p hlmFieldDescription>{{ 'monitor.edit.pushUrlHint' | transloco }}</p>
      </hlm-field>
      <hlm-field>
        <label for="cron" hlmFieldLabel>{{ 'monitor.edit.push.cron' | transloco }}</label>
        <input
          class="font-mono text-sm"
          id="cron"
          autocomplete="off"
          formControlName="cron"
          hlmInput
          placeholder="0 2 * * *"
          type="text" />
        <p hlmFieldDescription>{{ 'monitor.edit.push.cronHint' | transloco }}</p>
        <pu-field-errors pattern="monitor.edit.push.cronInvalid" />
      </hlm-field>
      <hlm-field class="max-w-sm">
        <label for="gracePeriod" hlmFieldLabel>
          {{ 'monitor.edit.push.gracePeriod' | transloco }}
        </label>
        <pu-duration-input
          [unitLabelText]="'monitor.edit.push.gracePeriodUnit' | transloco"
          formControlName="gracePeriodSeconds"
          inputId="gracePeriod" />
        <p hlmFieldDescription>{{ 'monitor.edit.push.gracePeriodHint' | transloco }}</p>
        <hlm-field-error>{{ 'monitor.edit.push.gracePeriodInvalid' | transloco }}</hlm-field-error>
      </hlm-field>
    </div>
  `,
  selector: 'pu-monitor-edit-form-push-data',
  imports: [
    ReactiveFormsModule,
    CopyIconButton,
    DurationInput,
    FieldErrors,
    TranslocoPipe,
    HlmInputImports,
    HlmInputGroupImports,
    HlmFieldImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MonitorEditFormPushData {
  protected readonly form = inject(MonitorEditFormDataService).pushDataFormGroup;
  private readonly pushIdControl = this.form.controls.pushId;
  private readonly pushId = toSignal(this.pushIdControl.valueChanges, {
    initialValue: this.pushIdControl.value,
  });

  protected readonly pushUrl = computed(
    () =>
      `https://${window.location.host}/api/v1/public/push/${this.pushId()}?status=UP&title=OK&message=&pingMs=`,
  );
}
