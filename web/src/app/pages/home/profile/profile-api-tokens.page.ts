import {ChangeDetectionStrategy, Component} from '@angular/core';

import {TranslocoPipe} from '@jsverse/transloco';

import {ApiTokenTable} from '@app/components/api-token';
import {PageHeader} from '@app/components/settings';

@Component({
  template: `
    <pu-page-header
      [title]="'apiToken.title' | transloco"
      [description]="'profile.apiTokensDescription' | transloco" />
    <pu-api-token-table />
  `,
  selector: 'pu-profile-api-tokens-page',
  imports: [TranslocoPipe, PageHeader, ApiTokenTable],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfileApiTokensPage {}
