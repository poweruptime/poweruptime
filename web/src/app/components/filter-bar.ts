import {ChangeDetectionStrategy, Component, computed, inject, input} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {ActivatedRoute, Params, Router} from '@angular/router';

import {TranslocoPipe} from '@jsverse/transloco';
import {NgIcon} from '@ng-icons/core';
import {HlmBadgeImports} from '@spartan-ng/helm/badge';
import {HlmButtonImports} from '@spartan-ng/helm/button';

/** Filters in query parameters that start with `prefix`, followed by a button that removes all of them */
@Component({
  template: `
    <ng-content />
    @if (activeFilters().length; as count) {
      <button (click)="reset()" hlmBtn type="button" variant="ghost">
        <ng-icon class="text-[length:--spacing(4)]" name="bootstrapXLg" />
        {{ 'general.resetFilters' | transloco }}
        <span hlmBadge variant="secondary">{{ count }}</span>
      </button>
    }
  `,
  selector: 'pu-filter-bar',
  host: {class: 'flex flex-wrap items-center gap-3 empty:hidden'},
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIcon, TranslocoPipe, HlmBadgeImports, HlmButtonImports],
})
export class FilterBar {
  private readonly router = inject(Router);
  private readonly activatedRoute = inject(ActivatedRoute);

  readonly prefix = input('filter.');

  private readonly queryParams = toSignal(this.activatedRoute.queryParams, {
    initialValue: this.activatedRoute.snapshot.queryParams,
  });
  protected readonly activeFilters = computed(() =>
    Object.keys(this.queryParams()).filter((it) => it.startsWith(this.prefix())),
  );

  protected reset() {
    // The current page may not exist without the filters
    const page = this.prefix().replace('filter.', '') + 'page';

    void this.router.navigate([], {
      relativeTo: this.activatedRoute,
      queryParamsHandling: 'merge',
      queryParams: Object.fromEntries([...this.activeFilters(), page].map((it) => [it, null])),
      replaceUrl: true,
    });
  }
}

export const hasActiveFilters = (prefix: string) => (params: Params) =>
  Object.keys(params).some((it) => it.startsWith(prefix));
