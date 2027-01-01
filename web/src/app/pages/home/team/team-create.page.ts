import {ChangeDetectionStrategy, Component, inject} from '@angular/core';

import {TranslocoPipe} from '@jsverse/transloco';

import {PageHeader} from '@app/components/settings';
import {TeamEditForm} from '@app/components/team';
import {TeamEditStore} from '@app/services';

@Component({
  template: `
    <div class="mx-auto max-w-3xl pb-8">
      <pu-page-header
        [title]="'team.create.create' | transloco"
        [description]="'team.create.description' | transloco" />
      <pu-team-edit-form
        [isSaving]="teamEditStore.isPending()"
        [team]="undefined"
        (submitCreate)="teamEditStore.create($event)" />
    </div>
  `,
  selector: 'pu-team-create-page',
  imports: [TranslocoPipe, PageHeader, TeamEditForm],
  providers: [TeamEditStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeamCreatePage {
  protected readonly teamEditStore = inject(TeamEditStore);
}
