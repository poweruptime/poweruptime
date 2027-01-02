import {ChangeDetectionStrategy, Component, computed, input, model, viewChild} from '@angular/core';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmLabelImports} from '@spartan-ng/helm/label';
import {HlmPopoverImports} from '@spartan-ng/helm/popover';
import {HlmSelectImports} from '@spartan-ng/helm/select';

import {BackendType, MonitorDataType} from '@app/api';
import {MonitorCheckerDataValueLabelPipe} from '@app/pipes';

import {SearchInput} from '../search-input';
import {Status} from './monitor-status';
import {StatusFilter} from './status-filter';

const TYPES: MonitorDataType[] = [
  'HTTP',
  'TCP',
  'ICMP',
  'SSL_CERTIFICATE',
  'DNS',
  'DOMAIN_EXPIRY',
  'PUSH',
  'SMTP',
  'WEBSOCKET',
  'GRPC',
  'POSTGRESQL',
  'MYSQL',
  'REDIS',
  'RABBITMQ',
  'MQTT',
];

/** Search and status are always visible, the less common filters are in a popover. Put the main action inside */
@Component({
  template: `
    <div class="flex items-center gap-2">
      <pu-search-input class="min-w-0 flex-1 sm:w-auto" [(value)]="search" />

      <hlm-popover align="end" sideOffset="5">
        <button
          class="relative"
          [attr.aria-label]="'monitor.list.moreFilters' | transloco"
          hlmBtn
          hlmPopoverTrigger
          size="icon"
          type="button"
          variant="outline">
          <ng-icon class="text-[length:--spacing(4)]" name="bootstrapFilter" />
          @if (moreCount(); as count) {
            <span
              class="bg-primary text-primary-foreground absolute -end-1.5 -top-1.5 flex size-4.5 items-center justify-center rounded-full text-xs">
              {{ count }}
            </span>
          }
        </button>
        <hlm-popover-content *hlmPopoverPortal="let ctx">
          <div class="grid gap-2">
            <label hlmLabel for="monitorTypes">{{ 'general.type' | transloco }}</label>
            <hlm-select-multiple [(value)]="types">
              <hlm-select-trigger class="w-full" buttonId="monitorTypes">
                <hlm-select-placeholder>{{ 'general.all' | transloco }}</hlm-select-placeholder>
                <ng-template hlmSelectValues let-values>
                  <hlm-select-values-content>
                    @for (value of values; track value) {
                      {{ value | monitorCheckerDataValueLabel | transloco }}{{ $last ? '' : ',' }}
                    }
                  </hlm-select-values-content>
                </ng-template>
              </hlm-select-trigger>
              <hlm-select-content *hlmSelectPortal>
                <hlm-select-group>
                  @for (type of availableTypes; track type) {
                    <hlm-select-item [value]="type">
                      {{ type | monitorCheckerDataValueLabel | transloco }}
                    </hlm-select-item>
                  }
                </hlm-select-group>
              </hlm-select-content>
            </hlm-select-multiple>
          </div>
          <div class="grid gap-2">
            <label hlmLabel for="monitorTags">{{ 'general.tags' | transloco }}</label>
            <hlm-select-multiple
              [(value)]="selectedTags"
              [disabled]="tags().length === 0 && selectedTags()?.length === 0">
              <hlm-select-trigger class="w-full" buttonId="monitorTags">
                <hlm-select-placeholder>{{ 'general.all' | transloco }}</hlm-select-placeholder>
                <ng-template hlmSelectValues let-values>
                  <hlm-select-values-content>
                    @for (value of values; track value) {
                      {{ value }}{{ $last ? '' : ',' }}
                    }
                  </hlm-select-values-content>
                </ng-template>
              </hlm-select-trigger>
              <hlm-select-content *hlmSelectPortal>
                <hlm-select-group>
                  @for (tag of tags(); track tag.name) {
                    <hlm-select-item [value]="tag.name">{{ tag.name }}</hlm-select-item>
                  }
                </hlm-select-group>
              </hlm-select-content>
            </hlm-select-multiple>
          </div>
          <button
            [disabled]="moreCount() === 0"
            (click)="types.set([]); selectedTags.set([])"
            hlmBtn
            size="sm"
            type="button"
            variant="outline">
            {{ 'general.resetFilters' | transloco }}
          </button>
        </hlm-popover-content>
      </hlm-popover>

      <ng-content />
    </div>

    <pu-status-filter [(value)]="statuses" [counts]="counts()" />
  `,
  selector: 'pu-monitors-filter',
  host: {class: 'grid grid-cols-1 gap-2'},
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MonitorCheckerDataValueLabelPipe,
    NgIcon,
    SearchInput,
    StatusFilter,
    TranslocoPipe,
    HlmButtonImports,
    HlmLabelImports,
    HlmPopoverImports,
    HlmSelectImports,
  ],
})
export class MonitorsFilter {
  readonly search = model.required<string | null>();
  readonly statuses = model.required<Status[] | null>();
  readonly types = model.required<MonitorDataType[] | null>();
  readonly selectedTags = model.required<string[] | null>();

  readonly tags = input<BackendType['TagDto'][]>([]);
  readonly dashboard = input<BackendType['MonitorDashboardResponse']>();

  protected readonly availableTypes = TYPES;

  protected readonly moreCount = computed(
    () => (this.types()?.length ?? 0) + (this.selectedTags()?.length ?? 0),
  );
  protected readonly counts = computed(() => {
    const dashboard = this.dashboard();
    return (
      dashboard && {
        UP: dashboard.upCount,
        DOWN: dashboard.downCount,
        MAINTENANCE: dashboard.maintenanceCount,
        PAUSED: dashboard.pausedCount,
      }
    );
  });

  private readonly searchInput = viewChild.required(SearchInput);

  focus() {
    this.searchInput().focus();
  }
}
