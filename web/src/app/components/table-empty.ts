import {ChangeDetectionStrategy, Component, input} from '@angular/core';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmEmptyImports} from '@spartan-ng/helm/empty';

// i(bootstrapTrash)
/** Shown below the header of a table without rows. Title and description are translation keys */
@Component({
  template: `
    <div class="border border-dashed" hlmEmpty>
      <div hlmEmptyHeader>
        <div hlmEmptyMedia variant="icon">
          <ng-icon class="text-[length:--spacing(6)]" [name]="icon()" />
        </div>
        <div hlmEmptyTitle>{{ title() | transloco }}</div>
        <div hlmEmptyDescription>{{ description() | transloco }}</div>
      </div>
    </div>
  `,
  selector: 'pu-table-empty',
  host: {class: 'mt-2 block'},
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIcon, TranslocoPipe, HlmEmptyImports],
})
export class TableEmpty {
  readonly icon = input('bootstrapSearch');
  readonly title = input('general.noResults');
  readonly description = input('general.noResultsHint');
}
