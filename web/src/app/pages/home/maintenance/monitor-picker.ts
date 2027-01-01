import {LowerCasePipe} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  input,
  signal,
} from '@angular/core';
import {ControlValueAccessor, NG_VALUE_ACCESSOR} from '@angular/forms';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmCheckboxImports} from '@spartan-ng/helm/checkbox';
import {HlmInputGroupImports} from '@spartan-ng/helm/input-group';
import {HlmLabelImports} from '@spartan-ng/helm/label';
import {HlmSkeletonImports} from '@spartan-ng/helm/skeleton';
import {HlmTooltipImports} from '@spartan-ng/helm/tooltip';

import {BackendType} from '@app/api';
import {MonitorStatusBackground} from '@app/directives';

/** Its value contains the ids of the selected monitors */
@Component({
  template: `
    @if (monitors(); as all) {
      @if (all.length) {
        <div class="overflow-hidden rounded-md border" [class.border-destructive]="invalid()">
          <div class="flex flex-wrap items-center gap-x-4 gap-y-2 border-b p-3">
            <div class="flex items-center gap-3">
              <hlm-checkbox
                [checked]="allVisibleSelected()"
                [disabled]="isDisabled() || !visible().length"
                [indeterminate]="someVisibleSelected() && !allVisibleSelected()"
                (checkedChange)="toggleVisible()"
                inputId="monitors-all" />
              <label hlmLabel for="monitors-all">
                {{ 'maintenance.monitorsSelectAll' | transloco }}
              </label>
            </div>
            <span class="text-muted-foreground text-sm" aria-live="polite">
              {{
                'maintenance.monitorsSelected'
                  | transloco: {count: selected().size, total: all.length}
              }}
            </span>
            <div class="w-full sm:ms-auto sm:w-64" hlmInputGroup>
              <div hlmInputGroupAddon>
                <ng-icon class="text-[length:--spacing(4)]" name="bootstrapSearch" />
              </div>
              <input
                id="monitors-search"
                [attr.aria-label]="'maintenance.monitorsSearch' | transloco"
                [placeholder]="'maintenance.monitorsSearch' | transloco"
                [value]="search()"
                (input)="search.set($any($event.target).value)"
                (keydown.enter)="$event.preventDefault()"
                hlmInputGroupInput
                type="text"
                autocomplete="off" />
            </div>
          </div>
          <ul class="grid max-h-80 overflow-y-auto p-1 sm:grid-cols-2">
            @for (monitor of visible(); track monitor.id) {
              <li class="hover:bg-muted/50 flex min-w-0 items-center gap-3 rounded-sm px-2">
                <hlm-checkbox
                  [checked]="selected().has(monitor.id)"
                  [disabled]="isDisabled()"
                  [inputId]="'monitor-' + monitor.id"
                  (checkedChange)="toggle(monitor.id)" />
                <label
                  class="min-w-0 flex-1 cursor-pointer py-2 leading-snug font-normal"
                  [for]="'monitor-' + monitor.id"
                  hlmLabel>
                  <span
                    class="size-2 shrink-0 rounded-full"
                    [hlmTooltip]="'monitor.status.' + (monitor.status | lowercase) | transloco"
                    [monitor-status-background]="monitor.status"></span>
                  <span class="truncate">{{ monitor.name }}</span>
                  <span class="text-muted-foreground ms-auto shrink-0 text-xs">
                    {{ 'monitor.checker.' + monitor.type | transloco }}
                  </span>
                </label>
              </li>
            } @empty {
              <li class="text-muted-foreground p-6 text-center text-sm sm:col-span-2">
                {{ 'maintenance.monitorsNoMatch' | transloco }}
              </li>
            }
          </ul>
        </div>
      } @else {
        <p class="text-muted-foreground rounded-md border border-dashed p-6 text-center text-sm">
          {{ 'maintenance.monitorsNone' | transloco }}
        </p>
      }
    } @else {
      <hlm-skeleton class="h-48 w-full" />
    }
  `,
  selector: 'pu-monitor-picker',
  providers: [
    {provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => MonitorPicker), multi: true},
  ],
  imports: [
    LowerCasePipe,
    TranslocoPipe,
    NgIcon,
    MonitorStatusBackground,
    HlmCheckboxImports,
    HlmInputGroupImports,
    HlmLabelImports,
    HlmSkeletonImports,
    HlmTooltipImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MonitorPicker implements ControlValueAccessor {
  /** Undefined while they are loading */
  readonly monitors = input.required<BackendType['MonitorMinResponse'][] | undefined>();
  readonly invalid = input(false);

  protected readonly search = signal('');
  protected readonly selected = signal<ReadonlySet<string>>(new Set());
  protected readonly isDisabled = signal(false);
  private onChange?: (ids: string[]) => void;

  protected readonly visible = computed(() => {
    const search = this.search().trim().toLowerCase();
    return (this.monitors() ?? []).filter(({name}) => name.toLowerCase().includes(search));
  });
  protected readonly someVisibleSelected = computed(() =>
    this.visible().some(({id}) => this.selected().has(id)),
  );
  protected readonly allVisibleSelected = computed(
    () => !!this.visible().length && this.visible().every(({id}) => this.selected().has(id)),
  );

  protected toggle(id: string) {
    const selected = new Set(this.selected());
    if (!selected.delete(id)) selected.add(id);
    this.update(selected);
  }

  /** Monitors hidden by the search stay as they are */
  protected toggleVisible() {
    const selected = new Set(this.selected());
    const select = !this.allVisibleSelected();
    for (const {id} of this.visible()) {
      if (select) selected.add(id);
      else selected.delete(id);
    }
    this.update(selected);
  }

  private update(selected: Set<string>) {
    this.selected.set(selected);
    this.onChange?.([...selected]);
  }

  writeValue(ids: string[]): void {
    this.selected.set(new Set(ids));
  }
  registerOnChange(fn: (ids: string[]) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(_: unknown): void {}
  setDisabledState(isDisabled: boolean): void {
    this.isDisabled.set(isDisabled);
  }
}
