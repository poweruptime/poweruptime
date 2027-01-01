import {NgOptimizedImage} from '@angular/common';
import {Component, input} from '@angular/core';
import {RouterLink} from '@angular/router';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmBadgeImports} from '@spartan-ng/helm/badge';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmCardImports} from '@spartan-ng/helm/card';
import {HlmTooltipImports} from '@spartan-ng/helm/tooltip';
import {StopPropagationDirective} from 'dfx-helper';

import {BackendType} from '@app/api';
import {Pattern} from '@app/directives';
import {BackendImagePipe} from '@app/pipes';

import {TeamCardMonitorCount} from './team-card-monitor-count';

@Component({
  template: `
    @let _team = team();
    <a class="group relative h-[230px] py-0" [routerLink]="_team.id" hlmCard>
      <div
        class="relative z-20 aspect-video h-30 w-full overflow-hidden rounded-t-xl"
        [style.background-color]="'#dfdbe5'">
        <div
          class="absolute inset-0 transition-transform duration-200 group-hover:scale-110"
          [style.background-position]="'center'"
          [pu-pattern]="_team.id"></div>
      </div>
      <hlm-card-header>
        @if (_team.image?.fileId; as fileId) {
          <div class="relative h-0">
            <div class="bg-card absolute -top-20 left-0 z-30 rounded-xl">
              <img
                [ngSrc]="fileId | backendImage"
                [alt]="_team.name + ' logo'"
                width="80"
                height="80" />
            </div>
          </div>
        }
        <div class="flex min-w-0 items-center justify-between gap-2">
          <h3 class="truncate" hlmCardTitle>{{ _team.name }}</h3>
          <!-- The negative margin puts the icon, not its button, in line with the counts below -->
          <div class="-me-2 flex shrink-0 items-center gap-1">
            @if (_team.personal) {
              <span hlmBadge variant="secondary">{{ 'general.personal' | transloco }}</span>
            }
            <a
              [routerLink]="_team.id + '/edit'"
              [hlmTooltip]="'team.settings.settings' | transloco"
              hlmBtn
              stopPropagation
              variant="ghost"
              size="icon-sm">
              <ng-icon class="text-[length:--spacing(4)]" name="bootstrapGear" />
            </a>
          </div>
        </div>
        <pu-team-card-monitor-count class="min-w-0" [team]="_team" hlmCardDescription />
      </hlm-card-header>
    </a>
  `,
  selector: 'pu-team-card',
  imports: [
    RouterLink,
    StopPropagationDirective,
    TeamCardMonitorCount,
    TranslocoPipe,
    HlmTooltipImports,
    HlmButtonImports,
    NgIcon,
    HlmBadgeImports,
    Pattern,
    HlmCardImports,
    NgOptimizedImage,
    BackendImagePipe,
  ],
})
export class TeamCard {
  readonly team = input.required<BackendType['TeamResponse']>();
}
