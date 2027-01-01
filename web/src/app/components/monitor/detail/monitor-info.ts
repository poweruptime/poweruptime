import {ChangeDetectionStrategy, Component, input} from '@angular/core';
import {RouterLink} from '@angular/router';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmBadgeImports} from '@spartan-ng/helm/badge';
import {HlmCardImports} from '@spartan-ng/helm/card';

import {BackendType} from '@app/api';
import {Tag} from '@app/directives';

@Component({
  template: `
    @let _monitor = monitor();
    <section class="h-full" hlmCard>
      <div hlmCardHeader>
        <h2 class="text-base font-semibold" hlmCardTitle>
          {{ 'monitor.details.configuration' | transloco }}
        </h2>
      </div>
      <dl
        class="[&_dt]:text-muted-foreground grid grid-cols-[auto_1fr] items-baseline gap-x-6 gap-y-3"
        hlmCardContent>
        @if (_monitor.description; as description) {
          <dt>{{ 'general.description' | transloco }}</dt>
          <dd class="break-words whitespace-pre-wrap">{{ description }}</dd>
        }

        <dt>{{ 'general.notifications' | transloco }}</dt>
        <dd class="flex flex-wrap gap-2">
          @for (method of _monitor.notificationMethods; track method.id) {
            <a
              [routerLink]="'/t/' + _monitor.team.id + '/notification-methods/' + method.id"
              hlmBadge
              variant="outline">
              <ng-icon name="bootstrapBell" />
              {{ method.name }}
            </a>
          } @empty {
            <span>{{ 'monitor.details.noNotifications' | transloco }}</span>
          }
        </dd>

        @if (_monitor.retries; as retries) {
          <dt>{{ 'monitor.edit.retries' | transloco }}</dt>
          <dd>{{ retries }}</dd>
        }

        @if (_monitor.resendAfter; as resendAfter) {
          <dt>{{ 'monitor.details.reminder' | transloco }}</dt>
          <dd>{{ 'monitor.details.resendAfter' | transloco: {resendAfter} }}</dd>
        }

        @if (_monitor.upsideDown) {
          <dt>{{ 'monitor.edit.upsideDown' | transloco }}</dt>
          <dd>{{ 'general.activated' | transloco }}</dd>
        }

        @if (_monitor.tags.length > 0) {
          <dt>{{ 'general.tags' | transloco }}</dt>
          <dd class="flex flex-wrap gap-2">
            @for (tag of _monitor.tags; track tag.name) {
              <a
                class="text-xs whitespace-nowrap"
                [pu-tag]="tag.variant"
                [queryParams]="{'search.tag': tag.name}"
                [routerLink]="[]"
                clickable
                queryParamsHandling="merge">
                {{ tag.name }}
              </a>
            }
          </dd>
        }
      </dl>
    </section>
  `,
  selector: 'pu-monitor-info',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIcon, RouterLink, Tag, TranslocoPipe, HlmBadgeImports, HlmCardImports],
})
export class MonitorInfo {
  readonly monitor = input.required<BackendType['MonitorMaxResponse']>();
}
