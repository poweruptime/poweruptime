import {ChangeDetectionStrategy, Component, inject} from '@angular/core';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmSkeletonImports} from '@spartan-ng/helm/skeleton';

import {BackendType} from '@app/api';
import {
  InstanceSettingsGeneralForm,
  InstanceSettingsPermissionsForm,
  InstanceSettingsRetentionForm,
  InstanceSettingsSponsorshipForm,
  InstanceSettingsVersionCheckForm,
} from '@app/components/instance-settings';
import {PageHeader} from '@app/components/settings';
import {
  InstanceAvailableTimezonesStore,
  InstanceSettingsStore,
  InstanceSettingsSupportStore,
  InstanceSettingsVersionCheckStore,
} from '@app/services';

@Component({
  template: `
    <pu-page-header
      [title]="'nav.instanceSettings' | transloco"
      [description]="'instanceSettings.description' | transloco" />
    <div class="grid gap-6">
      @if (instanceSettingsStore.settings(); as settings) {
        <pu-instance-settings-general-form
          [availableTimezones]="instanceAvailableTimezonesStore.availableTimezones()"
          [settings]="settings"
          (submitCreate)="submitGeneralForm($event)" />

        <pu-instance-settings-permissions-form
          [settings]="settings"
          (submitCreate)="submitPermissionsForm($event)" />

        <pu-instance-settings-retention-form
          [settings]="settings"
          (submitCreate)="submitRetentionForm($event)" />

        <pu-instance-settings-version-check-form
          class="scroll-mt-4"
          id="version-check"
          [isLoading]="instanceSettingsVersionCheckStore.isPending()"
          [settings]="settings"
          (submitSettings)="submitVersionCheck($event)" />

        <pu-instance-settings-sponsorship-form
          [isLoading]="instanceSettingsSupportStore.isPending()"
          [settings]="settings"
          (submitCreate)="submitSponsorshipForm($event)" />
      } @else {
        <hlm-skeleton class="h-72 w-full rounded-xl" />
        <hlm-skeleton class="h-56 w-full rounded-xl" />
        <hlm-skeleton class="h-56 w-full rounded-xl" />
      }
    </div>
  `,
  selector: 'pu-instance-settings-overview-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    TranslocoPipe,
    PageHeader,
    HlmSkeletonImports,
    InstanceSettingsGeneralForm,
    InstanceSettingsRetentionForm,
    InstanceSettingsPermissionsForm,
    InstanceSettingsSponsorshipForm,
    InstanceSettingsVersionCheckForm,
  ],
})
export class InstanceSettingsOverviewPage {
  readonly instanceSettingsStore = inject(InstanceSettingsStore);
  readonly instanceSettingsSupportStore = inject(InstanceSettingsSupportStore);
  readonly instanceSettingsVersionCheckStore = inject(InstanceSettingsVersionCheckStore);
  readonly instanceAvailableTimezonesStore = inject(InstanceAvailableTimezonesStore);

  constructor() {
    this.instanceAvailableTimezonesStore.load();
  }

  submitGeneralForm(it: BackendType['InstanceSettingsResponse']) {
    this.instanceSettingsStore.setTimezone(it.timezone);
    this.instanceSettingsStore.setShowNewVersionDialog(it.showNewVersionDialog);
    this.instanceSettingsStore.setTrustOAuthProviderMFA(it.trustOAuthProviderMFA);
  }

  submitPermissionsForm(it: BackendType['InstanceSettingsResponse']) {
    this.instanceSettingsStore.setPermissions(it);
  }

  submitRetentionForm(it: BackendType['SettingRetentionDto']) {
    this.instanceSettingsStore.setRetention(it);
  }

  submitSponsorshipForm(it: BackendType['InstanceSettingSupportDto']) {
    this.instanceSettingsSupportStore.setSupport(it);
  }

  submitVersionCheck(it: BackendType['InstanceSettingVersionCheckDto']) {
    this.instanceSettingsVersionCheckStore.setVersionCheck(it);
  }
}
