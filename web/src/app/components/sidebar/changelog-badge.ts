import {ChangeDetectionStrategy, Component, inject} from '@angular/core';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmBadgeImports} from '@spartan-ng/helm/badge';

import {ChangelogStore} from '@app/services';
import {environment} from '@app/util';

@Component({
  template: `
    <span class="bg-blue-600 py-0 pe-0 text-white" hlmBadge variant="secondary">
      <button
        class="flex min-h-6 cursor-pointer items-center gap-1"
        (click)="
          changelogStore.load(changelogStore.lastVersion()); setLastVersionStorageToCurrentVersion()
        "
        type="button">
        <ng-icon name="bootstrapInfoCircleFill" />
        <span class="max-sm:hidden">{{ 'nav.updated' | transloco: {version} }}</span>
        <span class="sm:hidden">{{ version }}</span>
      </button>
      <button
        class="grid size-6 cursor-pointer place-items-center"
        [attr.aria-label]="'general.close' | transloco"
        (click)="setLastVersionStorageToCurrentVersion()"
        type="button">
        <ng-icon name="bootstrapXCircleFill" />
      </button>
    </span>
  `,
  selector: 'pu-changelog-badge',
  imports: [NgIcon, HlmBadgeImports, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChangelogBadge {
  protected readonly changelogStore = inject(ChangelogStore);
  protected readonly version = environment.version;

  setLastVersionStorageToCurrentVersion() {
    this.changelogStore.lastVersion.set(this.version);
  }
}
