import {ChangeDetectionStrategy, Component, inject} from '@angular/core';

import {TranslocoPipe} from '@jsverse/transloco';

import {ApiTokenTable} from '@app/components/api-token';
import {PageHeader} from '@app/components/settings';
import {TeamEditStore} from '@app/services';

@Component({
  template: `
    @if (teamEditStore.team(); as team) {
      <pu-page-header
        [title]="'apiToken.title' | transloco"
        [description]="'team.apiTokensDescription' | transloco: {name: team.name}" />
      <pu-api-token-table [canCreate]="team.membershipRole === 'ADMIN'" [teamId]="team.id" />
    }
  `,
  selector: 'pu-team-api-tokens-page',
  imports: [TranslocoPipe, PageHeader, ApiTokenTable],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeamApiTokensPage {
  protected readonly teamEditStore = inject(TeamEditStore);
}
