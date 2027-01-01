import {ChangeDetectionStrategy, Component} from '@angular/core';
import {RouterOutlet} from '@angular/router';

import {TranslocoPipe} from '@jsverse/transloco';

import {SettingsLayout, SettingsNavItem} from '@app/components/settings';

@Component({
  template: `
    <pu-settings-layout [items]="items" [label]="'nav.instanceSettings' | transloco">
      <div class="min-w-0"><router-outlet /></div>
    </pu-settings-layout>
  `,
  selector: 'instance-settings-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, SettingsLayout, TranslocoPipe],
})
export class InstanceSettingsLayout {
  /**
   * t(general.general, general.users, general.teams, instanceSettings.info)
   * i(bootstrapSliders, bootstrapPerson, bootstrapPeople, bootstrapInfoCircle)
   */
  protected readonly items: SettingsNavItem[] = [
    {label: 'general.general', icon: 'bootstrapSliders', link: '/settings/overview'},
    {label: 'general.users', icon: 'bootstrapPerson', link: '/settings/users'},
    {label: 'general.teams', icon: 'bootstrapPeople', link: '/settings/teams'},
    {label: 'instanceSettings.info', icon: 'bootstrapInfoCircle', link: '/settings/info'},
  ];
}
