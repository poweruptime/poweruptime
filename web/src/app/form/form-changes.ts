import {
  DOCUMENT,
  DestroyRef,
  ElementRef,
  Injectable,
  afterNextRender,
  inject,
  signal,
} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {FormGroup} from '@angular/forms';
import {CanDeactivateFn, Router} from '@angular/router';

import {translate} from '@jsverse/transloco';

import {injectConfirmChoice$} from '@app/components/_dialog/confirm-dialog';

/** Passed to the router when a form was saved, so that leaving it asks nothing */
export const SAVED = 'saved';

/** All forms on the page that lose something when it is left */
@Injectable({providedIn: 'root'})
class UnsavedChanges {
  private readonly forms = new Set<() => boolean>();

  constructor() {
    inject(DOCUMENT).defaultView?.addEventListener('beforeunload', (event) => {
      if (this.any()) event.preventDefault();
    });
  }

  any = () => [...this.forms].some((isChanged) => isChanged());
  add(isChanged: () => boolean) {
    this.forms.add(isChanged);
    return () => this.forms.delete(isChanged);
  }
}

/** Asks before unsaved changes are lost */
export const unsavedChangesGuard: CanDeactivateFn<unknown> = () => {
  const isSaved = inject(Router).currentNavigation()?.extras.info === SAVED;
  const confirm$ = injectConfirmChoice$();
  return (
    isSaved ||
    !inject(UnsavedChanges).any() ||
    confirm$(
      translate('form.leave.title'),
      translate('form.leave.description'),
      translate('form.leave.confirm'),
    )
  );
};

/** Empty inputs are `null`, an empty text or missing, depending on who wrote them last */
const serialize = (value: unknown) =>
  JSON.stringify(value, (_, it) => (it === '' || it === null ? undefined : it)) ?? '';

/**
 * Tells whether the user changed a form. `dirty` can't be used for it, because some controls write their value once
 * they are loaded. Everything that happens before the user touches the form therefore belongs to the saved values.
 */
export function injectFormChanges(form: FormGroup) {
  const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  const destroyRef = inject(DestroyRef);
  const isChanged = signal(false);
  let isTouched = false;
  let saved: Record<string, string> = {};
  /** What the server sent last. Differs from `saved`, because forms may hold the same values in another shape */
  const server: Record<string, string> = {};

  const current = () =>
    Object.fromEntries(Object.entries(form.getRawValue()).map(([key, it]) => [key, serialize(it)]));
  const compare = () => {
    const values = current();
    if (!isTouched) saved = values;
    isChanged.set(Object.keys(values).some((key) => values[key] !== saved[key]));
  };
  saved = current();

  const touch = () => (isTouched = true);
  // Editors are iframes, only the window notices when they get the focus
  const onBlur = () => {
    if (host.contains(document.activeElement)) touch();
  };
  afterNextRender(() => {
    // Text from an input method reaches the form at the end of a composition, before the `input` event
    for (const event of ['pointerdown', 'keydown', 'compositionstart', 'input', 'drop']) {
      host.addEventListener(event, touch, {capture: true});
    }
    window.addEventListener('blur', onBlur);
    destroyRef.onDestroy(() => window.removeEventListener('blur', onBlur));
  });
  destroyRef.onDestroy(inject(UnsavedChanges).add(isChanged));
  form.valueChanges.pipe(takeUntilDestroyed(destroyRef)).subscribe(compare);

  return {
    isChanged: isChanged.asReadonly(),
    /**
     * Shows the values from the server. What the user is editing stays, unless the server has something new for it,
     * because other parts of the page may be saved in the meantime.
     */
    sync(values: object) {
      for (const [key, value] of Object.entries(values)) {
        const control = form.get(key);
        if (!control) continue;
        const next = serialize(value);
        if (isTouched && next === server[key]) continue;
        server[key] = next;
        control.patchValue(value);
        saved[key] = serialize(control.getRawValue());
      }
      compare();
    },
    /** The current values are the saved ones */
    markSaved() {
      isTouched = false;
      compare();
    },
  };
}
