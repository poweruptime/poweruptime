import {LowerCasePipe} from '@angular/common';
import {ChangeDetectionStrategy, Component, computed, input} from '@angular/core';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmCardImports} from '@spartan-ng/helm/card';
import {HlmTooltipImports} from '@spartan-ng/helm/tooltip';

import type {BackendType} from '@app/api';
import {MonitorStatusBackground} from '@app/directives';

import {MaintenanceBadge} from './maintenance-badge';
import {dateTimeFormat, formatMinutes, minutesBetween} from './maintenance-time';

/** The settings that can not be changed */
@Component({
  template: `
    @let it = maintenance();
    <section hlmCard>
      <div hlmCardHeader>
        <h3 hlmCardTitle>{{ 'general.overview' | transloco }}</h3>
      </div>
      <dl class="grid gap-4 text-sm" hlmCardContent>
        @if (showSchedule()) {
          <div class="grid gap-1">
            <dt class="text-muted-foreground">{{ 'maintenance.start' | transloco }}</dt>
            <dd>{{ times().start }}</dd>
          </div>
          <div class="grid gap-1">
            <dt class="text-muted-foreground">{{ 'maintenance.end' | transloco }}</dt>
            <dd>{{ times().end ?? ('maintenance.openEnded' | transloco) }}</dd>
          </div>
          @if (times().duration; as duration) {
            <div class="grid gap-1">
              <dt class="text-muted-foreground">{{ 'maintenance.duration' | transloco }}</dt>
              <dd>{{ duration }}</dd>
            </div>
          }
          <div class="grid gap-1">
            <dt class="text-muted-foreground">{{ 'maintenance.zone' | transloco }}</dt>
            <dd>{{ it.timeZone }}</dd>
          </div>
        }
        <div class="grid gap-1">
          <dt class="text-muted-foreground">{{ 'maintenance.visibility' | transloco }}</dt>
          <dd><pu-maintenance-badge [value]="it.visibility" /></dd>
        </div>
        <div class="grid gap-1">
          <dt class="text-muted-foreground">{{ 'maintenance.behavior' | transloco }}</dt>
          <dd><pu-maintenance-badge [value]="it.alertBehavior" /></dd>
        </div>
        <div class="grid gap-2">
          <dt class="text-muted-foreground">{{ 'maintenance.monitors' | transloco }}</dt>
          @for (monitor of it.monitors; track monitor.id) {
            <dd class="flex min-w-0 items-center gap-2">
              <span
                class="size-2 shrink-0 rounded-full"
                [hlmTooltip]="'monitor.status.' + (monitor.status | lowercase) | transloco"
                [monitor-status-background]="monitor.status"></span>
              <span class="truncate">{{ monitor.name }}</span>
            </dd>
          }
        </div>
      </dl>
    </section>
  `,
  selector: 'pu-maintenance-overview',
  imports: [
    LowerCasePipe,
    TranslocoPipe,
    MaintenanceBadge,
    MonitorStatusBackground,
    HlmCardImports,
    HlmTooltipImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MaintenanceOverview {
  readonly maintenance = input.required<BackendType['MaintenanceResponse']>();
  readonly locale = input.required<string>();
  readonly showSchedule = input(false);

  protected readonly times = computed(() => {
    const {startsAt, endsAt, timeZone} = this.maintenance();
    const format = dateTimeFormat(this.locale(), timeZone);
    return {
      start: format.format(new Date(startsAt)),
      end: endsAt && format.format(new Date(endsAt)),
      duration: endsAt && formatMinutes(minutesBetween(startsAt, endsAt), this.locale()),
    };
  });
}
