import {Signal, computed, inject} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';

import {TranslocoService} from '@jsverse/transloco';

/**
 * Translated label of a value, for inputs such as `itemToString`.
 * The function changes when the translations are loaded, otherwise a label could stay empty or a raw key.
 */
export function injectLabel<T>(toKey: (value: T) => string): Signal<(value: T) => string> {
  const transloco = inject(TranslocoService);
  const translation = toSignal(transloco.selectTranslation());

  return computed(() => {
    const isLoaded = !!translation();
    return (value: T) => (isLoaded ? transloco.translate(toKey(value)) : '');
  });
}
