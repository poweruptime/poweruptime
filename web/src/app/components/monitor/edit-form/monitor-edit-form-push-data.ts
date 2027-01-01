import {ChangeDetectionStrategy, Component, computed, inject} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmFieldImports} from '@spartan-ng/helm/field';
import {HlmInputGroupImports} from '@spartan-ng/helm/input-group';

import {CopyIconButton} from '@app/components';

import {MonitorEditFormDataService} from './monitor-edit-form-data.service';

@Component({
  template: `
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
  `,
  selector: 'pu-monitor-edit-form-push-data',
  imports: [CopyIconButton, TranslocoPipe, HlmInputGroupImports, HlmFieldImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MonitorEditFormPushData {
  private readonly pushIdControl = inject(MonitorEditFormDataService).pushDataFormGroup.controls
    .pushId;
  private readonly pushId = toSignal(this.pushIdControl.valueChanges, {
    initialValue: this.pushIdControl.value,
  });

  protected readonly pushUrl = computed(
    () =>
      `https://${window.location.host}/api/v1/public/push/${this.pushId()}?status=UP&title=OK&message=&pingMs=`,
  );
}
