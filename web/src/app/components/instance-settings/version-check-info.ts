import {ChangeDetectionStrategy, Component, inject} from '@angular/core';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmButtonImports} from '@spartan-ng/helm/button';

import {InstanceSettingsVersionCheckStore} from '@app/services';

import {CopyIconButton} from '../copy-icon-button';

@Component({
  template: `
    @let latest = store.versionCheck()?.version;
    <div
      class="bg-muted/40 flex flex-wrap items-center justify-between gap-4 rounded-lg border p-4">
      <div class="flex items-center gap-3">
        @if (latest) {
          <ng-icon class="text-xl text-blue-500" name="bootstrapArrowUpCircleFill" />
          <div>
            <p class="font-medium">
              {{ 'instanceSettings.versionCheck.available' | transloco: {version: latest} }}
            </p>
            <p class="text-muted-foreground flex items-center gap-1">
              {{ 'instanceSettings.versionCheck.updateWith' | transloco }}
              <code class="text-foreground font-mono">./pu update</code>
              <pu-copy-icon-button content="./pu update" />
            </p>
          </div>
        } @else {
          <ng-icon class="text-xl text-emerald-500" name="bootstrapCheck2Circle" />
          <p class="font-medium">{{ 'instanceSettings.versionCheck.upToDate' | transloco }}</p>
        }
      </div>
      <div class="flex flex-wrap gap-2">
        @if (latest) {
          <a
            href="https://github.com/poweruptime/poweruptime/blob/main/CHANGELOG.md"
            hlmBtn
            size="sm"
            variant="outline"
            target="_blank"
            rel="noopener">
            Changelog
            <ng-icon class="text-[length:--spacing(3.5)]" name="bootstrapBoxArrowUpRight" />
          </a>
        }
        <button
          [disabled]="store.isPending()"
          (click)="store.makeVersionCheck({versionCheckEnabled: true, skipCache: true})"
          hlmBtn
          size="sm"
          variant="outline"
          type="button">
          {{ 'instanceSettings.versionCheck.checkNow' | transloco }}
        </button>
      </div>
    </div>
  `,
  selector: 'pu-version-check-info',
  imports: [CopyIconButton, NgIcon, HlmButtonImports, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VersionCheckInfo {
  protected readonly store = inject(InstanceSettingsVersionCheckStore);
}
