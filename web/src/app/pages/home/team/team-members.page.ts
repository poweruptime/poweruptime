import {ChangeDetectionStrategy, Component, inject} from '@angular/core';

import {TranslocoPipe} from '@jsverse/transloco';

import {TableEmpty} from '@app/components';
import {PageHeader} from '@app/components/settings';
import {TeamInviteList, TeamUserTable} from '@app/components/team';
import {TeamEditStore} from '@app/services';

@Component({
  template: `
    @if (teamEditStore.team(); as team) {
      <pu-page-header
        [title]="'team.members.title' | transloco"
        [description]="'team.members.pageDescription' | transloco: {name: team.name}" />
      @if (team.role === 'ADMIN' && !team.personal) {
        <div class="grid grid-cols-1 gap-6">
          <pu-team-user-table [teamId]="team.id" />
          <pu-team-invite-list [teamId]="team.id" />
        </div>
      } @else {
        <!-- t(team.members.unavailable, team.members.unavailablePersonal, team.members.unavailableMember) -->
        <!-- i(bootstrapPeople) -->
        <pu-table-empty
          [description]="
            team.personal ? 'team.members.unavailablePersonal' : 'team.members.unavailableMember'
          "
          icon="bootstrapPeople"
          title="team.members.unavailable" />
      }
    }
  `,
  selector: 'pu-team-members-page',
  imports: [TranslocoPipe, PageHeader, TableEmpty, TeamUserTable, TeamInviteList],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeamMembersPage {
  protected readonly teamEditStore = inject(TeamEditStore);
}
