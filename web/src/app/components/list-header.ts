import {ChangeDetectionStrategy, Component, computed, inject, input} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {ActivatedRoute, Router} from '@angular/router';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmBadgeImports} from '@spartan-ng/helm/badge';
import {HlmButtonImports} from '@spartan-ng/helm/button';

/**
 * Top of a list page: heading, main action (`action` attribute) and visible filters.
 * Filters are stored in query parameters that start with `filter.`
 */
@Component({
  template: `
    <div class="flex min-h-9 flex-wrap items-center justify-between gap-3">
      <h1 class="text-3xl font-semibold">{{ title() }}</h1>
      <div class="flex flex-wrap items-center gap-2">
        <ng-content select="[action]" />
      </div>
    </div>

    <div class="flex flex-wrap items-center gap-3 empty:hidden">
      <ng-content />
      @if (activeFilters().length; as count) {
        <button (click)="reset()" hlmBtn type="button" variant="ghost">
          <ng-icon class="text-[length:--spacing(4)]" name="bootstrapXLg" />
          {{ 'general.resetFilters' | transloco }}
          <span hlmBadge variant="secondary">{{ count }}</span>
        </button>
      }
    </div>
  `,
  selector: 'pu-list-header',
  host: {class: 'grid gap-4'},
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIcon, TranslocoPipe, HlmBadgeImports, HlmButtonImports],
})
export class ListHeader {
  private readonly router = inject(Router);
  private readonly activatedRoute = inject(ActivatedRoute);

  readonly title = input.required<string>();

  private readonly queryParams = toSignal(this.activatedRoute.queryParams, {
    initialValue: this.activatedRoute.snapshot.queryParams,
  });
  protected readonly activeFilters = computed(() =>
    Object.keys(this.queryParams()).filter((it) => it.startsWith('filter.')),
  );

  protected reset() {
    void this.router.navigate([], {
      relativeTo: this.activatedRoute,
      queryParamsHandling: 'merge',
      // The current page may not exist without the filters
      queryParams: Object.fromEntries([...this.activeFilters(), 'page'].map((it) => [it, null])),
      replaceUrl: true,
    });
  }
}
