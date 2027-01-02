import {MonoTypeOperatorFunction, debounce, defer, timer} from 'rxjs';

/**
 * Waits for the end of typing, but only if the searched text changed. The first query and other changes, like the page
 * or the team, are only delayed until all signals have settled.
 */
export function debounceTyping<T>(
  getText: (query: T) => string | null | undefined,
): MonoTypeOperatorFunction<T> {
  return (query$) =>
    defer(() => {
      let previous: {text: string} | undefined;
      return query$.pipe(
        debounce((query) => {
          const text = getText(query) ?? '';
          const isTyping = previous !== undefined && previous.text !== text;
          previous = {text};
          return timer(isTyping ? 275 : 0);
        }),
      );
    });
}
