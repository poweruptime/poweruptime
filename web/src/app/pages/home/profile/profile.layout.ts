import {ChangeDetectionStrategy, Component} from '@angular/core';
import {RouterOutlet} from '@angular/router';

import {TranslocoPipe} from '@jsverse/transloco';

import {SettingsLayout, SettingsNavItem} from '@app/components/settings';

@Component({
  template: `
    <pu-settings-layout [items]="items" [label]="'profile.settings' | transloco">
      <div class="min-w-0"><router-outlet /></div>
    </pu-settings-layout>
  `,
  selector: 'pu-profile-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, SettingsLayout, TranslocoPipe],
})
export class ProfileLayout {
  /**
   * t(general.general, general.security, general.sessions, apiToken.title)
   * i(bootstrapPersonCircle, bootstrapShieldLock, bootstrapLaptop, lucideKey)
   */
  protected readonly items: SettingsNavItem[] = [
    {label: 'general.general', icon: 'bootstrapPersonCircle', link: '/profile', exact: true},
    {label: 'general.security', icon: 'bootstrapShieldLock', link: '/profile/security'},
    {label: 'general.sessions', icon: 'bootstrapLaptop', link: '/profile/sessions'},
    {label: 'apiToken.title', icon: 'lucideKey', link: '/profile/api-tokens'},
  ];
}
