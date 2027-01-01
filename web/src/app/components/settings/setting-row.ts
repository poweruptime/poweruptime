import {ChangeDetectionStrategy, Component, input} from '@angular/core';

import {HlmFieldImports} from '@spartan-ng/helm/field';

/** A switch or another small control on the right of its label and explanation */
@Component({
  template: `
    <hlm-field class="items-start justify-between gap-6" orientation="horizontal">
      <hlm-field-content>
        <label [for]="for()" hlmFieldLabel>{{ label() }}</label>
        @if (hint(); as hint) {
          <p hlmFieldDescription>{{ hint }}</p>
        }
      </hlm-field-content>
      <ng-content />
    </hlm-field>
  `,
  selector: 'pu-setting-row',
  host: {class: 'block'},
  imports: [HlmFieldImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingRow {
  readonly label = input.required<string>();
  readonly hint = input<string>();
  readonly for = input.required<string>();
}
