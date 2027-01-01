import {NgTemplateOutlet} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  TemplateRef,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  linkedSignal,
  model,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';

import {finalize} from 'rxjs';

import {TranslocoPipe, translate} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {toast} from '@spartan-ng/brain/sonner';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmCheckboxImports} from '@spartan-ng/helm/checkbox';
import {HlmLabelImports} from '@spartan-ng/helm/label';
import {HlmSkeletonImports} from '@spartan-ng/helm/skeleton';
import {HlmSpinnerImports} from '@spartan-ng/helm/spinner';
import {HlmToggleGroupImports} from '@spartan-ng/helm/toggle-group';

import {PagedList} from './paged-list';

interface Item {
  id: string;
}

/** Shows an item of the list: `<ng-template [puPickRow]="list" let-item>` */
@Directive({selector: 'ng-template[puPickRow]'})
export class PickRow<T extends Item> {
  /** Only tells the type of the items */
  readonly list = input.required<PagedList<T>>({alias: 'puPickRow'});
  readonly template = inject<TemplateRef<{$implicit: T}>>(TemplateRef);

  static ngTemplateContextGuard<T extends Item>(
    _: PickRow<T>,
    context: unknown,
  ): context is {$implicit: T} {
    return true;
  }
}

/** With fewer items, everything is visible at once and needs no filters */
const SHORT_LIST = 8;

/**
 * Chooses several items of a list that may be too long to load at once. Content with the attribute `filters` is only
 * shown for long lists.
 */
@Component({
  template: `
    <div
      class="bg-card relative overflow-hidden rounded-xl border"
      [class.border-destructive]="invalid()">
      @if (isLong() && !readonly()) {
        <div class="border-b p-3 empty:hidden">
          <ng-content select="[filters]" />
        </div>
      }

      @if (header() && !readonly() && (isLong() || list().total() > 1)) {
        <div class="flex min-h-12 flex-wrap items-center gap-x-4 gap-y-2 border-b px-4 py-2">
          @if (view() === 'all') {
            <div class="flex items-center gap-3">
              <hlm-checkbox
                [checked]="allSelected()"
                [disabled]="isSelectingAll() || list().isPending() || list().total() === 0"
                [indeterminate]="someSelected() && !allSelected()"
                [inputId]="id + '-all'"
                (checkedChange)="toggleAll()" />
              <label class="font-normal" [for]="id + '-all'" hlmLabel>
                {{
                  (filtered() && !list().isOutdated() ? 'picker.selectMatches' : 'picker.selectAll')
                    | transloco: {count: list().total()}
                }}
              </label>
              @if (isSelectingAll()) {
                <hlm-spinner />
              }
            </div>
          } @else {
            <button
              class="-ms-2"
              [disabled]="selected().length === 0"
              (click)="selected.set([])"
              hlmBtn
              size="sm"
              type="button"
              variant="ghost">
              {{ 'picker.removeAll' | transloco }}
            </button>
          }
          @if (isLong()) {
            <hlm-toggle-group
              class="ms-auto"
              [attr.aria-label]="'picker.view' | transloco"
              [nullable]="false"
              [value]="view()"
              (valueChange)="view.set($any($event))"
              size="sm"
              type="single"
              variant="outline">
              <button class="px-3!" hlmToggleGroupItem type="button" value="all">
                {{ 'general.all' | transloco }}
              </button>
              <button class="px-3! tabular-nums" hlmToggleGroupItem type="button" value="selected">
                {{ 'picker.selected' | transloco: {count: selected().length} }}
              </button>
            </hlm-toggle-group>
          } @else {
            <span class="text-muted-foreground ms-auto text-sm tabular-nums">
              {{ 'picker.selected' | transloco: {count: selected().length} }}
            </span>
          }
        </div>
      }
      <p class="sr-only" aria-live="polite">
        {{ 'picker.selected' | transloco: {count: selected().length} }}
      </p>

      <div
        class="max-h-88 overflow-y-auto overscroll-contain transition-opacity"
        #scroller
        [attr.tabindex]="readonly() && rows().length > 0 ? 0 : null"
        [class.opacity-50]="view() === 'all' && list().isOutdated() && rows().length > 0"
        (scroll)="loadMore()">
        @if (rows().length > 0) {
          <ul
            class="grid grid-cols-1 gap-0.5 p-1"
            #listbox
            [attr.aria-label]="label()"
            [attr.aria-multiselectable]="readonly() ? null : true"
            [attr.role]="readonly() ? 'list' : 'listbox'">
            @for (item of rows(); track item.id) {
              @let isSelected = selectedIds().has(item.id);
              <li
                class="focus-visible:ring-ring/50 flex min-w-0 items-center gap-3 rounded-lg px-3 py-2 outline-none focus-visible:ring-3 focus-visible:ring-inset"
                [attr.aria-posinset]="readonly() ? null : $index + 1"
                [attr.aria-selected]="readonly() ? null : isSelected"
                [attr.aria-setsize]="readonly() || exclude() ? null : setSize()"
                [attr.role]="readonly() ? 'listitem' : 'option'"
                [attr.tabindex]="readonly() ? null : $index === activeIndex() ? 0 : -1"
                [class]="readonly() ? '' : 'hover:bg-muted/60 cursor-pointer select-none'"
                (click)="onClick(item, $index)"
                (keydown)="onKeydown($event)">
                @if (!readonly()) {
                  <!-- Looks like the checkbox of Spartan, but the whole row is the control -->
                  <span
                    class="flex size-4 shrink-0 items-center justify-center rounded-[4px] border"
                    [class]="
                      isSelected
                        ? 'bg-primary border-primary text-primary-foreground'
                        : 'border-input dark:bg-input/30'
                    "
                    aria-hidden="true">
                    @if (isSelected) {
                      <ng-icon class="text-[length:--spacing(3.5)]" name="lucideCheck" />
                    }
                  </span>
                }
                <div class="min-w-0 flex-1">
                  <ng-container
                    [ngTemplateOutlet]="row().template"
                    [ngTemplateOutletContext]="{$implicit: item}" />
                </div>
              </li>
            }
          </ul>
        }

        @if (view() === 'selected' || readonly()) {
          @if (rows().length === 0) {
            <p class="text-muted-foreground p-6 text-center text-sm">
              {{ 'picker.nothingSelected' | transloco }}
            </p>
          }
        } @else if (list().hasFailed()) {
          <div class="flex flex-wrap items-center justify-center gap-3 p-4 text-sm" role="alert">
            {{ 'picker.error' | transloco }}
            <button (click)="list().next()" hlmBtn size="sm" type="button" variant="outline">
              {{ 'picker.retry' | transloco }}
            </button>
          </div>
        } @else if (list().isPending() && (rows().length === 0 || !list().isOutdated())) {
          <div class="grid gap-2 p-3">
            <span class="sr-only">{{ 'general.loading' | transloco }}</span>
            <hlm-skeleton class="h-9 w-full" />
            <hlm-skeleton class="h-9 w-full" />
            <hlm-skeleton class="h-9 w-full" />
          </div>
        } @else if (rows().length === 0 && !list().hasMore()) {
          <p class="text-muted-foreground p-6 text-center text-sm">
            {{ filtered() ? ('picker.noMatches' | transloco) : emptyText() }}
          </p>
        }
      </div>
    </div>
  `,
  selector: 'pu-pick-list',
  host: {class: 'block min-w-0', '(keydown)': 'onSearchKeydown($event)'},
  imports: [
    NgTemplateOutlet,
    TranslocoPipe,
    NgIcon,
    HlmButtonImports,
    HlmCheckboxImports,
    HlmLabelImports,
    HlmSkeletonImports,
    HlmSpinnerImports,
    HlmToggleGroupImports,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PickList<T extends Item> {
  private static nextId = 0;
  protected readonly id = `pick-list-${PickList.nextId++}`;
  private readonly destroyRef = inject(DestroyRef);

  readonly list = input.required<PagedList<T>>();
  readonly selected = model.required<T[]>();
  readonly label = input.required<string>();
  /** Shown if there is nothing to choose from */
  readonly emptyText = input.required<string>();
  /** Whether the list only shows a part, because of a search or a filter */
  readonly filtered = input(false, {transform: booleanAttribute});
  readonly invalid = input(false, {transform: booleanAttribute});
  /** Shows what is selected and nothing else */
  readonly readonly = input(false, {transform: booleanAttribute});
  /** Hides "Select all" and "Selected" */
  readonly header = input(true, {transform: booleanAttribute});
  /** Shows the filters for short lists as well */
  readonly long = input(false, {transform: booleanAttribute});
  /** Items that are left out */
  readonly exclude = input<ReadonlySet<string>>();

  protected readonly row = contentChild.required<PickRow<T>>(PickRow);
  private readonly scroller = viewChild.required<ElementRef<HTMLElement>>('scroller');
  private readonly listbox = viewChild<ElementRef<HTMLElement>>('listbox');

  protected readonly view = signal<'all' | 'selected'>('all');
  private readonly active = signal(0);

  /** Filters make a list shorter, but must not disappear because of it */
  protected readonly isLong = linkedSignal<{isPartial: boolean; total: number}, boolean>({
    source: () => ({
      isPartial: this.filtered() || this.list().isOutdated(),
      total: this.list().total(),
    }),
    computation: ({isPartial, total}, previous) =>
      this.long() || (isPartial ? (previous?.value ?? false) : total > SHORT_LIST),
  });

  protected readonly selectedIds = computed(() => new Set(this.selected().map(({id}) => id)));
  /** What was selected when the view was opened, so that a row can be selected again after a wrong click */
  private readonly opened = linkedSignal<'all' | 'selected', T[]>({
    source: this.view,
    computation: (view) => (view === 'selected' ? untracked(this.selected) : []),
  });
  protected readonly rows = computed<T[]>(() => {
    if (this.view() === 'all' && !this.readonly()) {
      const exclude = this.exclude();
      const items = this.list().items();
      return exclude ? items.filter(({id}) => !exclude.has(id)) : items;
    }
    const known = this.list().known();
    const rows = new Map([...this.opened(), ...this.selected()].map((it) => [it.id, it]));
    // Loaded items have more details than the saved ones
    return [...rows.values()].map((it) => known.get(it.id) ?? it);
  });
  protected readonly activeIndex = computed(() => Math.min(this.active(), this.rows().length - 1));
  protected readonly setSize = computed(() =>
    this.view() === 'all' ? this.list().total() : this.rows().length,
  );

  protected readonly isSelectingAll = signal(false);
  /** The query whose matches are all selected, although not all of them are loaded */
  private readonly completeQuery = signal<object | undefined>(undefined);
  protected readonly someSelected = computed(() =>
    this.list()
      .items()
      .some(({id}) => this.selectedIds().has(id)),
  );
  protected readonly allSelected = computed(() => {
    const items = this.list().items();
    return (
      items.length > 0 &&
      items.every(({id}) => this.selectedIds().has(id)) &&
      (!this.list().hasMore() || this.completeQuery() === this.list().loadedQuery())
    );
  });

  constructor() {
    effect(() => {
      this.list().loadedQuery();
      this.view();
      this.active.set(0);
      this.scroller().nativeElement.scrollTop = 0;
    });
    // Too few rows to scroll, because the others are left out
    effect(() => {
      if (this.exclude() && this.rows().length < SHORT_LIST && !this.list().hasFailed()) {
        if (this.list().hasMore() && !this.list().isPending()) this.list().next();
      }
    });
  }

  protected loadMore() {
    const {scrollHeight, scrollTop, clientHeight} = this.scroller().nativeElement;
    if (this.view() === 'selected' || this.readonly() || this.list().hasFailed()) return;
    if (scrollHeight - scrollTop - clientHeight < 300 && !this.list().isPending()) {
      this.list().next();
    }
  }

  protected onClick(item: T, index: number) {
    if (this.readonly()) return;
    this.active.set(index);
    this.toggle(item);
  }

  private toggle(item: T) {
    this.completeQuery.set(undefined);
    this.selected.update((selected) =>
      selected.some(({id}) => id === item.id)
        ? selected.filter(({id}) => id !== item.id)
        : [...selected, item],
    );
  }

  protected toggleAll() {
    const list = this.list();
    const select = !this.allSelected();
    const query = list.loadedQuery();
    const apply = (items: T[]) => {
      const ids = new Set(items.map(({id}) => id));
      this.selected.update((selected) => [
        ...selected.filter(({id}) => select || !ids.has(id)),
        ...(select ? items.filter(({id}) => !selected.some((it) => it.id === id)) : []),
      ]);
      this.completeQuery.set(select ? query : undefined);
    };
    if (!list.hasMore()) {
      apply(list.items());
      return;
    }
    this.isSelectingAll.set(true);
    list
      .all()
      .pipe(
        finalize(() => this.isSelectingAll.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: apply,
        error: (error: unknown) => {
          console.error(error);
          toast.error(translate('picker.error'));
        },
      });
  }

  /** The list is one stop for the tab key, the arrow keys move inside of it */
  protected onKeydown(event: KeyboardEvent) {
    if (this.readonly()) return;
    const last = this.rows().length - 1;
    const index = this.activeIndex();
    const next = {ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: last}[event.key];
    if (next !== undefined) {
      event.preventDefault();
      this.focus(Math.max(0, Math.min(next, last)));
      if (next >= last) this.loadMore();
    } else if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      const item = this.rows()[index];
      if (item) this.toggle(item);
    }
  }

  private focus(index: number) {
    this.active.set(index);
    (this.listbox()?.nativeElement.children[index] as HTMLElement | undefined)?.focus();
  }

  protected onSearchKeydown(event: KeyboardEvent) {
    if (!(event.target instanceof HTMLInputElement)) return;
    // It would save the form around the list
    if (event.key === 'Enter') event.preventDefault();
    if (event.key === 'ArrowDown' && this.rows().length > 0) {
      event.preventDefault();
      this.focus(0);
    }
  }
}
