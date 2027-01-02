import {ChangeDetectionStrategy, Component, input} from '@angular/core';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmTabsImports} from '@spartan-ng/helm/tabs';
import {linkedQueryParam} from 'ngxtension/linked-query-param';

import {ListHeader} from '@app/components';
import {RecycleBinMonitorList} from '@app/components/monitor';
import {RecycleBinNotificationMethodPage} from '@app/components/notification-method';
import {RecycleBinStatusPageList} from '@app/components/status-page';

@Component({
  template: `
    <div class="grid grid-cols-1 gap-4">
      <pu-list-header [title]="'general.recycleBin' | transloco" />

      <hlm-tabs [tab]="tab()" (tabActivated)="tab.set($event)">
        <div class="overflow-x-auto overflow-y-hidden pb-2">
          <hlm-tabs-list class="h-auto p-0.5" aria-label="Notifications & check results tabs">
            <button class="gap-1.5" type="button" hlmTabsTrigger="monitors">
              <ng-icon class="text-[length:--spacing(4)]" name="lucideScreenShare" />
              {{ 'general.monitors' | transloco }}
            </button>
            <button class="gap-1.5" type="button" hlmTabsTrigger="notificationMethods">
              <ng-icon class="text-[length:--spacing(4)]" name="bootstrapBell" />
              {{ 'general.notificationMethods' | transloco }}
            </button>
            <button class="gap-1.5" type="button" hlmTabsTrigger="statusPages">
              <ng-icon class="text-[length:--spacing(4)]" name="bootstrapChatLeftQuote" />
              {{ 'general.statusPages' | transloco }}
            </button>
          </hlm-tabs-list>
        </div>
        @let _teamId = teamId();
        <div hlmTabsContent="monitors">
          <ng-template hlmTabsContentLazy>
            <pu-recycle-bin-monitor-list [teamId]="_teamId" />
          </ng-template>
        </div>
        <div hlmTabsContent="notificationMethods">
          <ng-template hlmTabsContentLazy>
            <pu-recycle-bin-notification-method-list [teamId]="_teamId" />
          </ng-template>
        </div>
        <div hlmTabsContent="statusPages">
          <ng-template hlmTabsContentLazy>
            <pu-recycle-bin-status-page-list [teamId]="_teamId" />
          </ng-template>
        </div>
      </hlm-tabs>
    </div>
  `,
  selector: 'pu-recycle-bin-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ListHeader,
    RecycleBinMonitorList,
    RecycleBinNotificationMethodPage,
    RecycleBinStatusPageList,
    TranslocoPipe,
    NgIcon,
    HlmTabsImports,
  ],
})
export class RecycleBinLayout {
  readonly teamId = input.required<string>();

  readonly tab = linkedQueryParam('tab', {
    defaultValue: 'monitors',
    queryParamsHandling: 'replace',
  });
}
