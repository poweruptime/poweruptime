import {ChangeDetectionStrategy, Component, computed, inject, input} from '@angular/core';
import {RouterLink} from '@angular/router';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmBadgeImports} from '@spartan-ng/helm/badge';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmButtonGroupImports} from '@spartan-ng/helm/button-group';
import {HlmCardImports} from '@spartan-ng/helm/card';
import {HlmDropdownMenuImports} from '@spartan-ng/helm/dropdown-menu';
import {HlmSkeletonImports} from '@spartan-ng/helm/skeleton';
import {HlmTabsImports} from '@spartan-ng/helm/tabs';
import {linkedQueryParam} from 'ngxtension/linked-query-param';

import {BackendType} from '@app/api';
import {CheckResultList, MonitorStatus, NotificationList} from '@app/components/monitor';
import {MonitorDetail} from '@app/components/monitor/detail';
import {IsTeamAdmin} from '@app/directives';
import {DurationPipe, MonitorCheckerDataValueLabelPipe} from '@app/pipes';
import {
  InfiniteMonitorsStore,
  MonitorActionStore,
  MonitorDetailStore,
  MonitorsSearchStore,
  MonitorsStore,
} from '@app/services';
import {injectBreadcrumbName} from '@app/services/breadcrumb.service';

import {MonitorEditPage} from './monitor-edit.page';

@Component({
  template: `
    @let _monitorId = monitorId();

    <hlm-tabs [tab]="tab()" (tabActivated)="tab.set($event)">
      <!-- 1px wider on both sides, because cards draw their border outside of their box -->
      <header class="bg-background sticky top-0 z-50 -mx-px mb-4 grid gap-3 border-b px-px">
        @let details = monitorDetailStore.monitor();
        @if (details ?? listedMonitor(); as monitor) {
          <div class="flex flex-wrap justify-between gap-4">
            <div class="grid min-w-0 gap-1">
              <div class="flex flex-wrap items-center gap-3">
                <h1 class="text-foreground text-2xl font-semibold break-words">
                  {{ monitor.name }}
                </h1>
                <pu-monitor-status [status]="monitor.status" size="lg" />
              </div>
              <div
                class="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                <a
                  [routerLink]="[]"
                  [queryParams]="{'search.type': monitor.type}"
                  hlmBadge
                  variant="outline"
                  queryParamsHandling="merge">
                  {{ monitor.type | monitorCheckerDataValueLabel | transloco }}
                </a>
                @if (target(); as target) {
                  @if (target.isUrl) {
                    <a
                      class="hover:text-foreground min-w-0 truncate underline underline-offset-4"
                      [href]="target.text"
                      rel="noopener noreferrer"
                      target="_blank">
                      {{ target.text }}
                    </a>
                  } @else {
                    <span>{{ target.text }}</span>
                  }
                }
                @if (details) {
                  <span>
                    {{
                      'monitor.details.check'
                        | transloco
                          : {testIntervalDuration: details.testIntervalSeconds * 1000 | duration}
                    }}
                  </span>
                }
              </div>
            </div>

            <!-- Details that are still loading could bring back the status from before the click -->
            <div *isTeamAdmin hlmButtonGroup>
              @if (monitor.status === 'PAUSED') {
                <button
                  [disabled]="!details"
                  (click)="monitorActionStore.start(_monitorId)"
                  variant="outline"
                  hlmBtn
                  type="button">
                  <ng-icon class="text-[length:--spacing(4)]" name="bootstrapPlayBtn" />
                  {{ 'general.start' | transloco }}
                </button>
              } @else {
                <button
                  [disabled]="!details"
                  (click)="monitorActionStore.pause(_monitorId)"
                  hlmBtn
                  variant="outline"
                  type="button">
                  <ng-icon class="text-[length:--spacing(4)]" name="bootstrapPauseBtn" />
                  {{ 'general.pause' | transloco }}
                </button>
              }
              <button
                [attr.aria-label]="'general.menu' | transloco"
                [hlmDropdownMenuTrigger]="menu"
                type="button"
                hlmBtn
                variant="outline"
                align="end">
                <ng-icon name="bootstrapThreeDotsVertical" />
              </button>
              <ng-template #menu>
                <hlm-dropdown-menu class="w-52">
                  <hlm-dropdown-menu-group>
                    <a hlmDropdownMenuItem href="/public/m/{{ _monitorId }}" target="_blank">
                      <ng-icon class="text-[length:--spacing(4)]" name="bootstrapBoxArrowUpRight" />
                      <span>{{ 'monitor.details.openPublic' | transloco }}</span>
                    </a>
                  </hlm-dropdown-menu-group>
                  <hlm-dropdown-menu-separator />
                  <hlm-dropdown-menu-group>
                    <button
                      (click)="monitorActionStore.clone({id: _monitorId})"
                      hlmDropdownMenuItem
                      type="button">
                      <ng-icon class="text-[length:--spacing(4)]" name="bootstrapCopy" />
                      <span>{{ 'general.copy' | transloco }}</span>
                    </button>
                    <button
                      class="hover:bg-destructive/10 dark:hover:bg-destructive/40"
                      (click)="monitorActionStore.delete(_monitorId)"
                      type="button"
                      hlmDropdownMenuItem
                      variant="destructive">
                      <ng-icon class="text-[length:--spacing(4)]" name="lucideTrash" />
                      <span>
                        {{ 'general.delete' | transloco }}
                      </span>
                    </button>
                  </hlm-dropdown-menu-group>
                </hlm-dropdown-menu>
              </ng-template>
            </div>
          </div>
        } @else {
          <div class="flex items-center justify-between">
            <hlm-skeleton class="h-12 w-64" />
            <hlm-skeleton class="h-12 w-12" />
          </div>
        }

        <div class="overflow-x-auto overflow-y-hidden">
          <hlm-tabs-list class="pb-1" aria-label="Monitor tabs" variant="line">
            <button class="px-2 sm:px-3" type="button" hlmTabsTrigger="overview">
              <ng-icon class="text-[length:--spacing(4)]" name="lucideLayoutDashboard" />
              {{ 'general.overview' | transloco }}
            </button>
            <button class="px-2 sm:px-3" type="button" hlmTabsTrigger="notifications">
              <ng-icon class="text-[length:--spacing(4)]" name="bootstrapBell" />
              {{ 'general.notifications' | transloco }}
            </button>
            <button class="px-2 sm:px-3" type="button" hlmTabsTrigger="checkResults">
              <ng-icon class="text-[length:--spacing(4)]" name="bootstrapListStars" />
              {{ 'general.checks' | transloco }}
            </button>
            <button class="px-2 sm:px-3" type="button" hlmTabsTrigger="settings">
              <ng-icon class="text-[length:--spacing(4)]" name="bootstrapGear" />
              {{ 'general.settings' | transloco }}
            </button>
          </hlm-tabs-list>
        </div>
      </header>

      <div hlmTabsContent="overview">
        <ng-template hlmTabsContentLazy>
          <pu-monitor-detail [monitorId]="_monitorId" />
        </ng-template>
      </div>
      <div hlmTabsContent="notifications">
        <ng-template hlmTabsContentLazy>
          <section hlmCard>
            <div hlmCardContent>
              <pu-notification-list [monitorId]="_monitorId" />
            </div>
          </section>
        </ng-template>
      </div>
      <div hlmTabsContent="checkResults">
        <ng-template hlmTabsContentLazy>
          <section hlmCard>
            <div hlmCardContent>
              <pu-check-result-list [monitorId]="_monitorId" />
            </div>
          </section>
        </ng-template>
      </div>
      <div hlmTabsContent="settings">
        <ng-template hlmTabsContentLazy>
          <!-- The navigation of the form sticks below the header -->
          <pu-monitor-edit-page class="block [--sticky-top:9rem]" isEditing />
        </ng-template>
      </div>
    </hlm-tabs>
  `,
  selector: 'monitor-detail-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [MonitorActionStore],
  imports: [
    DurationPipe,
    MonitorCheckerDataValueLabelPipe,
    MonitorStatus,
    MonitorDetail,
    CheckResultList,
    NotificationList,
    MonitorEditPage,
    IsTeamAdmin,
    RouterLink,
    TranslocoPipe,
    HlmTabsImports,
    NgIcon,
    HlmCardImports,
    HlmButtonImports,
    HlmButtonGroupImports,
    HlmDropdownMenuImports,
    HlmBadgeImports,
    HlmSkeletonImports,
  ],
})
export class MonitorDetailPage {
  readonly monitorId = input.required<string>();

  protected readonly monitorDetailStore = inject(MonitorDetailStore);
  protected readonly monitorActionStore = inject(MonitorActionStore);
  /** Search results, the list next to it, or the table it was opened from on a phone */
  private readonly listStores = [
    inject(MonitorsSearchStore, {optional: true}),
    inject(MonitorsStore, {optional: true}),
    inject(InfiniteMonitorsStore),
  ];

  /** The list already knows the name and the status while the details are loading */
  protected readonly listedMonitor = computed((): BackendType['MonitorResponse'] | undefined =>
    this.listStores
      .map((store) => store?.entityMap()[this.monitorId()])
      .find((monitor) => monitor !== undefined),
  );

  readonly tab = linkedQueryParam<string>('tab', {
    defaultValue: 'overview',
  });

  /** What is checked. Push monitors wait for a request and have no target */
  protected readonly target = computed(() => {
    const data = this.monitorDetailStore.monitor()?.data;
    switch (data?._type) {
      case 'HTTP':
      case 'SSL_CERTIFICATE':
        return {text: data.url, isUrl: true};
      case 'DNS':
        return {text: `${data.type} ${data.host}`, isUrl: false};
      case 'WEBSOCKET':
        return {text: data.url, isUrl: false};
      case 'DOMAIN_EXPIRY':
        return {text: data.domain, isUrl: false};
      case 'ICMP':
        return {text: data.host, isUrl: false};
      case 'PUSH':
      case undefined:
        return undefined;
      default:
        return {text: `${data?.host}:${data?.port}`, isUrl: false};
    }
  });

  constructor() {
    this.monitorDetailStore.loadMonitorById(this.monitorId);
    injectBreadcrumbName(() => (this.monitorDetailStore.monitor() ?? this.listedMonitor())?.name);
  }
}
