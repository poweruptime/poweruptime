import {
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import {ControlValueAccessor, NG_VALUE_ACCESSOR} from '@angular/forms';

import {
  CdkDrag,
  CdkDragDrop,
  CdkDragHandle,
  CdkDragPlaceholder,
  CdkDropList,
} from '@angular/cdk/drag-drop';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmComboboxImports} from '@spartan-ng/helm/combobox';

import {BackendType} from '@app/api';
import {MonitorStatus} from '@app/components/monitor/monitor-status';

export type GroupMonitor = BackendType['MonitorMinResponse'];

/** The monitors of a group. They can be dragged into the other groups of the same `cdkDropListGroup`. */
@Component({
  template: `
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
      <h4 class="text-sm font-medium">
        {{ 'general.monitors' | transloco }}
        <span class="text-muted-foreground font-normal tabular-nums">{{ ids().length }}</span>
      </h4>
      @if (!isDisabled()) {
        <label class="sr-only" [for]="'group-add-' + index()">
          {{ 'statusPage.edit.monitors.add' | transloco }}
        </label>
        <hlm-combobox
          [(search)]="monitorSearch"
          [itemToString]="nameOf"
          [value]="picked()"
          (closed)="monitorSearch.set('')"
          (valueChange)="add($event)"
          autoFocus="first-tabbable">
          <hlm-combobox-trigger [buttonId]="'group-add-' + index()">
            <ng-icon class="text-[length:--spacing(4)]" name="bootstrapPlusLg" />
            {{ 'statusPage.edit.monitors.add' | transloco }}
          </hlm-combobox-trigger>
          <div class="min-w-64" *hlmComboboxPortal hlmComboboxContent>
            <hlm-combobox-input
              [placeholder]="'general.search' | transloco"
              showTrigger="false"
              mode="popup" />
            <hlm-combobox-empty>
              {{
                (monitorSearch() === ''
                  ? 'statusPage.edit.monitors.search.noLeft'
                  : 'statusPage.edit.monitors.search.noFound'
                ) | transloco
              }}
            </hlm-combobox-empty>
            <div hlmComboboxList>
              @for (monitor of selectable(); track monitor.id) {
                <hlm-combobox-item [value]="monitor">{{ monitor.name }}</hlm-combobox-item>
              }
            </div>
          </div>
        </hlm-combobox>
      }
    </div>

    <ul
      class="monitor-list min-h-14 overflow-hidden rounded-lg border"
      [class.border-dashed]="ids().length === 0"
      [cdkDropListData]="this"
      [cdkDropListEnterPredicate]="isMonitor"
      (cdkDropListDropped)="drop($event)"
      cdkDropList>
      @for (id of ids(); track id) {
        @if (monitors().get(id); as monitor) {
          <li
            class="bg-card flex items-center gap-2 py-2 ps-2 pe-3 not-last:border-b"
            [cdkDragData]="id"
            [cdkDragDisabled]="isDisabled()"
            cdkDrag>
            <div class="bg-muted h-12" *cdkDragPlaceholder></div>
            @if (!isDisabled()) {
              <button
                class="text-muted-foreground cursor-grab touch-none"
                [id]="'monitor-handle-' + id"
                [attr.aria-label]="'statusPage.edit.moveItem' | transloco: {name: monitor.name}"
                (keydown.arrowDown)="$event.preventDefault(); move(id, 1)"
                (keydown.arrowUp)="$event.preventDefault(); move(id, -1)"
                cdkDragHandle
                hlmBtn
                size="icon-sm"
                type="button"
                variant="ghost">
                <ng-icon class="text-[length:--spacing(4)]" name="bootstrapGripVertical" />
              </button>
            }
            <span class="min-w-0 flex-1 truncate" [class.ps-2]="isDisabled()">
              {{ monitor.name }}
            </span>
            <pu-monitor-status [status]="monitor.status" />
            @if (!isDisabled()) {
              <button
                [attr.aria-label]="'general.removeItem' | transloco: {name: monitor.name}"
                (click)="remove(id)"
                hlmBtn
                size="icon-sm"
                type="button"
                variant="ghost">
                <ng-icon class="text-[length:--spacing(4)]" name="lucideX" />
              </button>
            }
          </li>
        }
      } @empty {
        <li class="text-muted-foreground px-4 py-4 text-center text-sm">
          {{ 'statusPage.edit.monitors.empty' | transloco }}
        </li>
      }
    </ul>
  `,
  styles: `
    .cdk-drag-animating,
    .monitor-list.cdk-drop-list-dragging li:not(.cdk-drag-placeholder) {
      transition: transform 250ms cubic-bezier(0, 0, 0.2, 1);
    }

    .cdk-drag-preview {
      border-radius: var(--radius-lg);
      box-shadow: 0 8px 24px rgb(0 0 0 / 0.2);
    }
  `,
  selector: 'pu-status-page-edit-form-group-monitors',
  host: {class: 'block'},
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => StatusPageEditFormGroupMonitors),
      multi: true,
    },
  ],
  imports: [
    CdkDropList,
    CdkDrag,
    CdkDragHandle,
    CdkDragPlaceholder,
    TranslocoPipe,
    NgIcon,
    MonitorStatus,
    HlmButtonImports,
    HlmComboboxImports,
  ],
})
export class StatusPageEditFormGroupMonitors implements ControlValueAccessor {
  readonly index = input.required<number>();
  readonly monitorSearch = model.required<string>();
  /** What the search found */
  readonly foundMonitors = input.required<GroupMonitor[]>();
  /** All monitors that are known by now, also the ones of the other groups */
  readonly monitors = input.required<ReadonlyMap<string, GroupMonitor>>();
  /** A monitor can be in one group only */
  readonly usedIds = input.required<ReadonlySet<string>>();

  readonly added = output<GroupMonitor>();

  readonly ids = signal<string[]>([]);
  protected readonly isDisabled = signal(false);
  protected readonly picked = signal<GroupMonitor | null>(null);
  protected readonly selectable = computed(() =>
    this.foundMonitors().filter(({id}) => !this.usedIds().has(id)),
  );
  protected readonly nameOf = (it: GroupMonitor) => it.name;
  /** Groups are dragged as well */
  protected readonly isMonitor = (drag: CdkDrag<unknown>) => typeof drag.data === 'string';

  private onChange?: (it: string[]) => void;

  protected add(monitor: GroupMonitor | null | undefined) {
    if (!monitor) return;
    this.added.emit(monitor);
    this.set([...this.ids(), monitor.id]);
    // The list stays ready for the next one
    this.picked.set(monitor);
    queueMicrotask(() => this.picked.set(null));
  }

  protected remove(id: string) {
    this.set(this.ids().filter((it) => it !== id));
  }

  protected move(id: string, offset: number) {
    const from = this.ids().indexOf(id);
    const to = from + offset;
    if (to < 0 || to >= this.ids().length) return;
    this.insert(id, to);
    // The element was moved, which takes the focus away
    setTimeout(() => document.getElementById('monitor-handle-' + id)?.focus());
  }

  protected drop(
    event: CdkDragDrop<StatusPageEditFormGroupMonitors, StatusPageEditFormGroupMonitors, string>,
  ) {
    const id = event.item.data;
    if (event.previousContainer !== event.container) event.previousContainer.data.remove(id);
    this.insert(id, event.currentIndex);
  }

  private insert(id: string, index: number) {
    const ids = this.ids().filter((it) => it !== id);
    ids.splice(index, 0, id);
    this.set(ids);
  }

  private set(ids: string[]) {
    this.ids.set(ids);
    this.onChange?.(ids);
  }

  writeValue(it: string[] | null): void {
    this.ids.set(it ?? []);
  }
  registerOnChange(fn: (it: string[]) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(): void {}
  setDisabledState(isDisabled: boolean): void {
    this.isDisabled.set(isDisabled);
  }
}
