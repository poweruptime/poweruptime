import {DatePipe} from '@angular/common';
import {ChangeDetectionStrategy, Component, computed, inject} from '@angular/core';
import {RouterLink} from '@angular/router';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmBadgeImports} from '@spartan-ng/helm/badge';

import {InstanceSettingsStore, InstanceSettingsVersionCheckStore} from '@app/services';

@Component({
  template: `
    @if (versionCheckEnabled()) {
      @if (instanceSettingsVersionCheckStore.versionCheck(); as version) {
        <a routerLink="/settings/overview" fragment="version-check">
          <span class="bg-blue-600 text-white" hlmBadge variant="secondary">
            <ng-icon name="bootstrapArrowDownCircleFill" />
            <span class="hidden md:block">{{ 'nav.updateAvailable' | transloco }}</span>
            {{ version.version }} ({{ version.date.split('T')[0] | date: 'dd.MM.yyyy' }})
          </span>
        </a>
      }
    }
  `,
  selector: 'pu-version-check-badge',
  imports: [NgIcon, HlmBadgeImports, RouterLink, DatePipe, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VersionCheckBadge {
  protected instanceSettingsVersionCheckStore = inject(InstanceSettingsVersionCheckStore);
  protected instanceSettings = inject(InstanceSettingsStore).settings;

  protected versionCheckEnabled = computed(
    () => this.instanceSettings()?.versionCheckEnabled ?? false,
  );

  constructor() {
    this.instanceSettingsVersionCheckStore.makeVersionCheck(
      computed(() => ({versionCheckEnabled: this.versionCheckEnabled()})),
    );
  }
}
