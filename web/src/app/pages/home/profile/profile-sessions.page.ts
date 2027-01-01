import {ChangeDetectionStrategy, Component} from '@angular/core';

import {TranslocoPipe} from '@jsverse/transloco';

import {ProfileSessionTable} from '@app/components/profile';
import {PageHeader} from '@app/components/settings';

@Component({
  template: `
    <pu-page-header
      [title]="'general.sessions' | transloco"
      [description]="'profile.sessionsDescription' | transloco" />
    <pu-profile-session-table />
  `,
  selector: 'pu-profile-sessions-page',
  imports: [TranslocoPipe, PageHeader, ProfileSessionTable],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfileSessionsPage {}
