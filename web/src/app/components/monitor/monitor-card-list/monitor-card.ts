import {ChangeDetectionStrategy, Component, computed, inject, input} from '@angular/core';
import {RouterLink, RouterLinkActive} from '@angular/router';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmCardImports} from '@spartan-ng/helm/card';
import {HlmContextMenuImports} from '@spartan-ng/helm/context-menu';
import {HlmDropdownMenuImports} from '@spartan-ng/helm/dropdown-menu';
import {HlmSkeletonImports} from '@spartan-ng/helm/skeleton';

import type {BackendType} from '@app/api';
import {Tag} from '@app/directives';
import {MonitorCheckerDataValueLabelPipe} from '@app/pipes';
import {LastCheckResultsStore, MonitorActionStore} from '@app/services';

import {MonitorStatus} from '../monitor-status';
import {UptimeBars} from '../uptime-timeline';

@Component({
  template: `
    @let _monitor = monitor();
    @let results = entities();
    <!-- The link covers the card, the tags are links of their own on top of it -->
    <div
      class="hover:bg-muted/50 relative h-[98px] justify-between gap-0 px-3 py-2.5 transition-colors"
      [class]="
        _monitor.status === 'DOWN'
          ? 'bg-red-50 ring-red-300 dark:bg-red-950/40 dark:ring-red-900'
          : ''
      "
      [class.ring-2!]="link.isActive"
      [class.ring-foreground/60!]="link.isActive"
      [hlmContextMenuTrigger]="menu"
      align="start"
      side="right"
      hlmCard>
      <div class="flex items-center justify-between gap-2">
        <h3 class="text-foreground truncate font-medium tracking-tight">
          <a
            class="focus-visible:after:ring-ring/50 outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-3"
            #link="routerLinkActive"
            [routerLink]="_monitor.id"
            ariaCurrentWhenActive="page"
            queryParamsHandling="merge"
            routerLinkActive>
            {{ _monitor.name }}
          </a>
        </h3>
        <pu-monitor-status [status]="_monitor.status" [uptime]="_monitor.oneDayUptime" />
      </div>

      @if (isLoading() && results.length === 0) {
        <hlm-skeleton class="h-5 w-full" />
      } @else {
        <!-- On top of the link for its tooltips, so it has to be a link as well -->
        <a
          class="relative z-10"
          [routerLink]="_monitor.id"
          aria-hidden="true"
          queryParamsHandling="merge"
          tabindex="-1">
          <pu-uptime-bars [checkResults]="results" />
        </a>
      }

      <div
        class="flex h-5 items-center justify-between gap-3 text-xs"
        [class]="_monitor.status === 'DOWN' ? 'text-foreground/70' : 'text-muted-foreground'">
        <!-- A long team name is cut off, otherwise a long tag -->
        <span class="whitespace-nowrap tabular-nums" [class]="showTeam() ? 'truncate' : 'shrink-0'">
          {{ _monitor.type | monitorCheckerDataValueLabel | transloco }}
          @let pingMs = results[0]?.pingMs ?? null;
          @if (pingMs !== null) {
            · {{ pingMs }} ms
          }
          @if (showTeam()) {
            · {{ _monitor.team.name }}
          }
        </span>
        <span class="flex items-center gap-1.5" [class]="showTeam() ? 'shrink-0' : 'min-w-0'">
          @for (tag of _monitor.tags.slice(0, maxTags()); track tag.name) {
            <a
              class="z-10 max-w-32 min-w-10 px-1.5 py-0.5"
              [pu-tag]="tag.variant"
              [routerLink]="[]"
              [queryParams]="{'search.tag': tag.name}"
              clickable
              queryParamsHandling="merge">
              <span class="truncate">{{ tag.name }}</span>
            </a>
          }
          @if (_monitor.tags.length > maxTags()) {
            <span class="relative z-10" [title]="hiddenTags()">
              +{{ _monitor.tags.length - maxTags() }}
            </span>
          }
        </span>
      </div>
    </div>
    <ng-template #menu>
      <hlm-dropdown-menu class="w-52">
        <hlm-dropdown-menu-group>
          @if (_monitor.status === 'PAUSED') {
            <button
              (click)="monitorActionStore.start(_monitor.id)"
              hlmDropdownMenuItem
              type="button">
              <ng-icon class="text-[length:--spacing(4)]" name="bootstrapPlayBtn" />
              {{ 'general.start' | transloco }}
            </button>
          } @else {
            <button
              (click)="monitorActionStore.pause(_monitor.id)"
              hlmDropdownMenuItem
              type="button">
              <ng-icon class="text-[length:--spacing(4)]" name="bootstrapPauseBtn" />
              {{ 'general.pause' | transloco }}
            </button>
          }
          <button
            (click)="monitorActionStore.clone({id: _monitor.id})"
            hlmDropdownMenuItem
            type="button">
            <ng-icon class="text-[length:--spacing(4)]" name="bootstrapCopy" />
            <span>{{ 'general.copy' | transloco }}</span>
          </button>
          <button
            class="hover:bg-destructive/10 dark:hover:bg-destructive/40"
            (click)="monitorActionStore.delete(_monitor.id)"
            type="button"
            hlmDropdownMenuItem
            variant="destructive">
            <ng-icon class="text-[length:--spacing(4)]" name="lucideTrash" />
            <span>
              {{ 'general.delete' | transloco }}
            </span>
          </button>
        </hlm-dropdown-menu-group>
        <hlm-dropdown-menu-separator />
        <hlm-dropdown-menu-group>
          <a hlmDropdownMenuItem href="/public/m/{{ _monitor.id }}" target="_blank">
            <ng-icon class="text-[length:--spacing(4)]" name="bootstrapBoxArrowUpRight" />
            <span>{{ 'monitor.details.openPublic' | transloco }}</span>
          </a>
        </hlm-dropdown-menu-group>
      </hlm-dropdown-menu>
    </ng-template>
  `,
  selector: 'pu-monitor-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [MonitorActionStore],
  imports: [
    RouterLink,
    UptimeBars,
    MonitorCheckerDataValueLabelPipe,
    MonitorStatus,
    Tag,
    RouterLinkActive,
    TranslocoPipe,
    HlmSkeletonImports,
    HlmCardImports,
    HlmContextMenuImports,
    HlmDropdownMenuImports,
    NgIcon,
  ],
})
export class MonitorCard {
  monitor = input.required<BackendType['MonitorResponse']>();

  protected checkResultsStore = inject(LastCheckResultsStore);
  protected readonly monitorActionStore = inject(MonitorActionStore);

  /** For lists with monitors of several teams */
  readonly showTeam = input(false);

  /** The name of the team needs the space of one tag */
  protected readonly maxTags = computed(() => (this.showTeam() ? 1 : 2));
  protected readonly hiddenTags = computed(() =>
    this.monitor()
      .tags.slice(this.maxTags())
      .map((it) => it.name)
      .join(', '),
  );

  entities = computed(() => this.checkResultsStore.resultsMap().get(this.monitor().id) ?? []);
  isLoading = computed(() => this.checkResultsStore.loading().has(this.monitor().id));
}
