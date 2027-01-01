import {ChangeDetectionStrategy, Component, computed, inject, input} from '@angular/core';
import {RouterOutlet} from '@angular/router';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmSkeletonImports} from '@spartan-ng/helm/skeleton';

import {SettingsLayout, SettingsNavItem} from '@app/components/settings';
import {TeamEditStore, TeamSettingsStore} from '@app/services';

@Component({
  template: `
    <pu-settings-layout [items]="items()" [label]="'team.settings.settings' | transloco">
      @if (teamEditStore.team()) {
        <div class="min-w-0"><router-outlet /></div>
      } @else {
        <div class="grid gap-6">
          <hlm-skeleton class="h-16 w-full max-w-md" />
          <hlm-skeleton class="h-72 w-full rounded-xl" />
          <hlm-skeleton class="h-48 w-full rounded-xl" />
        </div>
      }
    </pu-settings-layout>
  `,
  selector: 'pu-team-edit-layout',
  providers: [TeamEditStore, TeamSettingsStore],
  imports: [RouterOutlet, TranslocoPipe, SettingsLayout, HlmSkeletonImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeamEditLayout {
  protected readonly teamEditStore = inject(TeamEditStore);

  readonly teamId = input<string>();

  /**
   * t(general.general, team.members.title, apiToken.title)
   * i(bootstrapSliders, bootstrapPeople, lucideKey)
   */
  protected readonly items = computed<SettingsNavItem[]>(() => {
    const team = this.teamEditStore.team();
    const link = `/t/${this.teamId()}/edit`;
    return [
      {label: 'general.general', icon: 'bootstrapSliders', link, exact: true},
      // Nobody else can join a personal team, and only admins see who belongs to one
      ...(team && !team.personal && team.role === 'ADMIN'
        ? [{label: 'team.members.title', icon: 'bootstrapPeople', link: `${link}/members`}]
        : []),
      {label: 'apiToken.title', icon: 'lucideKey', link: `${link}/api-tokens`},
    ];
  });

  constructor() {
    this.teamEditStore.loadById(this.teamId);
  }
}
