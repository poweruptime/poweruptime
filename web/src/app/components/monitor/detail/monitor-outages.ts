import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {RouterLink} from '@angular/router';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmBadgeImports} from '@spartan-ng/helm/badge';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmCardImports} from '@spartan-ng/helm/card';
import {HlmSkeletonImports} from '@spartan-ng/helm/skeleton';
import {RepeatPipe} from 'ngxtension/repeat-pipe';

import {MonitorStatusText} from '@app/directives';
import {DurationPipe, RelativeTimeWithTooltip} from '@app/pipes';
import {StatusChangesStore} from '@app/services';

/** A Down and the Up that follows it are one outage with a duration */
@Component({
  template: `
    <section class="h-full" hlmCard>
      <div hlmCardHeader>
        <h2 class="text-base font-semibold" hlmCardTitle>
          {{ 'monitor.details.latestOutages' | transloco }}
        </h2>
        <div class="-me-3 -mt-1.5" hlmCardAction>
          <a
            [queryParams]="{tab: 'checkResults'}"
            [routerLink]="[]"
            hlmBtn
            queryParamsHandling="merge"
            size="sm"
            variant="ghost">
            {{ 'monitor.details.allChecks' | transloco }}
          </a>
        </div>
      </div>
      <div hlmCardContent>
        @if (statusChangesStore.isPending()) {
          <div class="grid gap-3">
            @for (i of 3 | repeat; track i) {
              <hlm-skeleton class="h-10 w-full" />
            }
          </div>
        } @else if (statusChangesStore.isUnavailable()) {
          <p class="text-muted-foreground flex items-center gap-2 py-2">
            <ng-icon name="lucideCircleAlert" />
            {{ 'general.error' | transloco }}
          </p>
        } @else {
          <ul class="divide-y">
            @for (outage of statusChangesStore.outages().slice(0, 5); track outage.id) {
              <li>
                <a
                  class="hover:bg-muted/50 -mx-2 flex items-center gap-3 rounded-md px-2 py-2.5"
                  [routerLink]="'c/' + outage.id + '/logs'">
                  <ng-icon
                    class="text-[length:--spacing(4.5)]"
                    monitor-status-text="DOWN"
                    name="lucideCircleX" />
                  <span class="grid min-w-0 flex-1">
                    <span class="truncate font-medium">{{ outage.title }}</span>
                    <pu-relative-time
                      class="text-muted-foreground"
                      [value]="outage.start"
                      format="yyyy.MM.dd HH:mm:ss" />
                  </span>
                  @if (outage.end; as end) {
                    <span class="text-muted-foreground tabular-nums">
                      {{ end - outage.start | duration }}
                    </span>
                  } @else {
                    <span class="text-red-700 dark:text-red-400" hlmBadge variant="destructive">
                      {{ 'monitor.details.ongoing' | transloco }}
                    </span>
                  }
                </a>
              </li>
            } @empty {
              <li class="text-muted-foreground flex items-center gap-2 py-2">
                <ng-icon monitor-status-text="UP" name="lucideCircleCheck" />
                {{ 'monitor.details.noOutages' | transloco }}
              </li>
            }
          </ul>
        }
      </div>
    </section>
  `,
  selector: 'pu-monitor-outages',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DurationPipe,
    MonitorStatusText,
    RelativeTimeWithTooltip,
    RepeatPipe,
    RouterLink,
    NgIcon,
    TranslocoPipe,
    HlmBadgeImports,
    HlmButtonImports,
    HlmCardImports,
    HlmSkeletonImports,
  ],
})
export class MonitorOutages {
  protected readonly statusChangesStore = inject(StatusChangesStore);
}
