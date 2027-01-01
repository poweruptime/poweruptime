import {ChangeDetectionStrategy, Component, computed, inject} from '@angular/core';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmAlertImports} from '@spartan-ng/helm/alert';
import {HlmBadgeImports} from '@spartan-ng/helm/badge';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmSkeletonImports} from '@spartan-ng/helm/skeleton';

import {InstanceSettingsRetentionForm} from '@app/components/instance-settings';
import {PageHeader, SettingsCard} from '@app/components/settings';
import {TeamEditForm, TeamSettings} from '@app/components/team';
import {InstanceAvailableTimezonesStore, TeamEditStore, TeamSettingsStore} from '@app/services';

@Component({
  template: `
    @if (teamEditStore.team(); as team) {
      <pu-page-header
        [title]="'team.settings.settings' | transloco"
        [description]="'team.edit.description' | transloco: {name: team.name}">
        @if (team.personal) {
          <span badge hlmBadge variant="secondary">{{ 'general.personal' | transloco }}</span>
        }
      </pu-page-header>

      <div class="grid gap-6">
        @if (!canEdit()) {
          <div hlmAlert>
            <ng-icon name="bootstrapLock" hlmAlertIcon />
            <p hlmAlertDescription>{{ 'team.memberHint' | transloco }}</p>
          </div>
        }

        <pu-team-edit-form
          [isSaving]="teamEditStore.isPending()"
          [readonly]="!canEdit()"
          [team]="team"
          (submitUpdate)="teamEditStore.update($event)" />

        @if (canEdit()) {
          @if (teamSettingsStore.settings(); as settings) {
            <pu-team-settings
              [availableTimezones]="timezonesStore.availableTimezones()"
              [settings]="settings"
              (submitCreate)="teamSettingsStore.setTimezone($event.timezone)" />

            <pu-instance-settings-retention-form
              [settings]="settings"
              (submitCreate)="teamSettingsStore.setRetention($event)" />
          } @else {
            <hlm-skeleton class="h-52 w-full rounded-xl" />
            <hlm-skeleton class="h-56 w-full rounded-xl" />
          }

          @if (!team.personal) {
            <pu-settings-card
              [title]="'team.delete.title' | transloco"
              destructive
              icon="bootstrapTrash3">
              <div class="flex flex-wrap items-center justify-between gap-4">
                <p class="text-muted-foreground max-w-prose">
                  {{ 'team.delete.description' | transloco }}
                </p>
                <button
                  id="team-delete"
                  [disabled]="teamEditStore.isPending()"
                  (click)="teamEditStore.delete(team)"
                  hlmBtn
                  type="button"
                  variant="destructive">
                  {{ 'team.delete.title' | transloco }}
                </button>
              </div>
            </pu-settings-card>
          }
        }
      </div>
    }
  `,
  selector: 'pu-team-general-page',
  imports: [
    TranslocoPipe,
    NgIcon,
    PageHeader,
    SettingsCard,
    TeamEditForm,
    TeamSettings,
    InstanceSettingsRetentionForm,
    HlmAlertImports,
    HlmBadgeImports,
    HlmButtonImports,
    HlmSkeletonImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeamGeneralPage {
  protected readonly teamEditStore = inject(TeamEditStore);
  protected readonly teamSettingsStore = inject(TeamSettingsStore);
  protected readonly timezonesStore = inject(InstanceAvailableTimezonesStore);

  protected readonly canEdit = computed(() => {
    const team = this.teamEditStore.team();
    return team?.role === 'ADMIN' && !team.deleted;
  });

  constructor() {
    this.timezonesStore.load();
    // Members are not allowed to see them
    this.teamSettingsStore.load(
      computed(() => (this.canEdit() ? this.teamEditStore.team()?.id : undefined)),
    );
  }
}
