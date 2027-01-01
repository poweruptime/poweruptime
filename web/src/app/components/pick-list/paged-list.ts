import {Signal, computed, signal} from '@angular/core';
import {takeUntilDestroyed, toObservable} from '@angular/core/rxjs-interop';

import {
  EMPTY,
  Observable,
  Subject,
  catchError,
  exhaustMap,
  filter,
  startWith,
  switchMap,
  tap,
  timer,
} from 'rxjs';

import {allPages} from '@app/util';

interface Page<T> {
  data: T[];
  numberOfItems: number;
  numberOfPages: number;
}

interface PageQuery {
  page: number;
  size: number;
}

const PAGE_SIZE = 30;

/**
 * A list that grows page by page. It starts again for every new query and loads nothing while the query is undefined.
 * Created with `injectPagedList`.
 */
export class PagedList<T extends {id: string}> {
  private readonly more$ = new Subject<void>();
  private readonly state = signal<{
    query?: object;
    items: T[];
    total: number;
    page: number;
    pages: number;
    isLoading: boolean;
    hasFailed: boolean;
  }>({items: [], total: 0, page: -1, pages: 0, isLoading: false, hasFailed: false});

  readonly items = computed(() => this.state().items);
  readonly total = computed(() => this.state().total);
  /** The query of the current items. They belong to the one before until the first page of the new one is there */
  readonly loadedQuery = computed(() => this.state().query);
  readonly isOutdated = computed(() => this.query() !== this.loadedQuery());
  readonly isPending = computed(() => this.state().isLoading || this.isOutdated());
  readonly hasFailed = computed(() => this.state().hasFailed && !this.isPending());
  readonly hasMore = computed(() => this.state().page + 1 < this.state().pages);

  /** Everything that was loaded so far, no matter for which query */
  readonly known = signal<ReadonlyMap<string, T>>(new Map());

  constructor(
    private readonly query: Signal<object | undefined>,
    private readonly load: (query: PageQuery) => Observable<Page<T>>,
  ) {
    toObservable(query)
      .pipe(
        filter((it) => it !== undefined),
        // Only the first one is not caused by typing
        switchMap((it, index) =>
          timer(index ? 275 : 0).pipe(
            switchMap(() => this.more$.pipe(startWith(undefined))),
            exhaustMap(() => this.loadNext(it)),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe();
  }

  next() {
    if (this.hasMore() || this.hasFailed()) this.more$.next();
  }

  /** Everything that matches the current query, also what is not loaded yet */
  all(): Observable<T[]> {
    const query = this.query();
    if (!query) return EMPTY;
    return allPages((page) => this.load({...query, page, size: 100})).pipe(
      tap((items) => this.remember(items)),
    );
  }

  private loadNext(query: object) {
    const page = this.state().query === query ? this.state().page + 1 : 0;
    this.state.update((it) => ({...it, isLoading: true}));
    return this.load({...query, page, size: PAGE_SIZE}).pipe(
      tap(({data, numberOfItems, numberOfPages}) => {
        this.remember(data);
        this.state.update(({items}) => ({
          query,
          // An item appears twice if another one before it was added in the meantime
          items: page
            ? [...items, ...data.filter(({id}) => !items.some((it) => it.id === id))]
            : data,
          total: numberOfItems,
          page,
          pages: numberOfPages,
          isLoading: false,
          hasFailed: false,
        }));
      }),
      catchError((error: unknown) => {
        console.error(error);
        this.state.update((it) => ({
          ...(page ? it : {items: [], total: 0, page: -1, pages: 0}),
          query,
          isLoading: false,
          hasFailed: true,
        }));
        return EMPTY;
      }),
    );
  }

  private remember(items: T[]) {
    this.known.update((known) => new Map([...known, ...items.map((it) => [it.id, it] as const)]));
  }
}

export function injectPagedList<T extends {id: string}, Q extends object>(
  query: Signal<Q | undefined>,
  load: (query: Q & PageQuery) => Observable<Page<T>>,
): PagedList<T> {
  // `load` only ever gets what `query` returned
  return new PagedList<T>(query, (it) => load(it as Q & PageQuery));
}
