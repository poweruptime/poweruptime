import {Signal} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {FormGroup} from '@angular/forms';

import {distinctUntilChanged, map} from 'rxjs';

export function injectIsValid(form: FormGroup): Signal<boolean> {
  return toSignal(
    form.statusChanges.pipe(
      map(() => form.valid),
      distinctUntilChanged(),
    ),
    {initialValue: form.valid},
  );
}
