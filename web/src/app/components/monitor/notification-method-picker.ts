import {
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  input,
  signal,
} from '@angular/core';
import {NG_VALUE_ACCESSOR} from '@angular/forms';

import {TranslocoPipe} from '@jsverse/transloco';
import {HlmBadgeImports} from '@spartan-ng/helm/badge';

import {BackendType, injectAPI} from '@app/api';
import {NotificationSenderDataValueLabelPipe} from '@app/pipes';

import {PagedList, PickList, PickRow, PickerControl, injectPagedList} from '../pick-list';
import {SearchInput} from '../search-input';

/** Saved selections only have the name and the type */
type PickableMethod = BackendType['NotificationMethodMinResponse'] &
  Partial<BackendType['NotificationMethodResponse']>;

/** Chooses several notification methods of a team */
@Component({
  template: `
    <pu-pick-list
      [emptyText]="'notificationMethod.picker.empty' | transloco"
      [filtered]="!!search()?.trim()"
      [label]="label()"
      [list]="list"
      [readonly]="isDisabled()"
      [selected]="selected()"
      (selectedChange)="select($event)">
      <pu-search-input class="sm:w-full" [(value)]="search" filters />
      <ng-template [puPickRow]="list" let-method>
        <div class="flex items-center gap-3">
          <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-medium">{{ method.name }}</p>
            <p class="text-muted-foreground truncate text-xs">
              {{ method.type | notificationSenderDataValueLabel | transloco }}
              @if (method.monitors; as monitors) {
                ·
                @switch (monitors.length) {
                  @case (0) {
                    {{ 'notificationMethod.picker.unused' | transloco }}
                  }
                  @case (1) {
                    {{ 'notificationMethod.picker.usedByOne' | transloco }}
                  }
                  @default {
                    {{
                      'notificationMethod.picker.usedByMany' | transloco: {count: monitors.length}
                    }}
                  }
                }
              }
            </p>
          </div>
          @if (method.useByDefault) {
            <span hlmBadge variant="outline">{{ 'general.default' | transloco }}</span>
          }
        </div>
      </ng-template>
    </pu-pick-list>
  `,
  selector: 'pu-notification-method-picker',
  host: {class: 'block min-w-0'},
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NotificationMethodPicker),
      multi: true,
    },
  ],
  imports: [
    TranslocoPipe,
    NotificationSenderDataValueLabelPipe,
    PickList,
    PickRow,
    SearchInput,
    HlmBadgeImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotificationMethodPicker extends PickerControl<PickableMethod> {
  private readonly api = injectAPI();

  readonly teamId = input.required<string | undefined>();
  readonly label = input.required<string>();

  protected readonly search = signal<string | null>('');
  private readonly query = computed(() => {
    const teamId = this.teamId();
    if (!teamId || this.isDisabled()) return undefined;
    return {teamId, name: this.search()?.trim() || undefined, sort: ['name_asc']};
  });
  protected readonly list: PagedList<PickableMethod> = injectPagedList(this.query, (query) =>
    this.api.get('/v1/notification-method', {params: {query}}),
  );

  protected override toValue({id, name, type}: PickableMethod) {
    return {id, name, type};
  }
}
