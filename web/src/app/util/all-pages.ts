import {EMPTY, Observable, expand, reduce} from 'rxjs';

export function allPages<T>(
  load: (page: number) => Observable<{numberOfPages: number; data: T[]}>,
) {
  return load(0).pipe(
    expand((response, index) => (index + 1 < response.numberOfPages ? load(index + 1) : EMPTY)),
    reduce((items, page) => {
      items.push(...page.data);
      return items;
    }, [] as T[]),
  );
}
