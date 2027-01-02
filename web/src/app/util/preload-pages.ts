import {isPlatformBrowser} from '@angular/common';
import {ApplicationRef, Injectable, PLATFORM_ID, inject} from '@angular/core';
import {PreloadingStrategy, Route} from '@angular/router';

import {Observable, catchError, defer, firstValueFrom, from, of} from 'rxjs';

import {AuthStore} from '@app/services';

/** `data` of routes that someone who is logged in does not open next */
export const NO_PRELOAD = {preload: false};

/**
 * Loads the code of the other pages once the current one is done, so that a click only waits for the data.
 * One file after the other and only while the browser is idle, so it does not get in the way of anything visible.
 */
@Injectable({providedIn: 'root'})
export class PreloadPages implements PreloadingStrategy {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly application = inject(ApplicationRef);
  private readonly authStore = inject(AuthStore);
  private queue: Promise<unknown> = Promise.resolve();

  preload(route: Route, load: () => Observable<unknown>): Observable<unknown> {
    if (!this.isBrowser || route.data?.['preload'] === false || isSavingData()) {
      return of(null);
    }

    return defer(() => {
      // Public pages stay small, they do not know the other pages
      if (!this.authStore.isLoggedIn()) {
        return of(null);
      }
      this.queue = this.queue
        .then(() => this.application.whenStable())
        .then(() => idle())
        // The click on the page tries it again
        .then(() => firstValueFrom(load().pipe(catchError(() => of(null))), {defaultValue: null}));
      return from(this.queue);
    });
  }
}

function isSavingData(): boolean {
  return !!(navigator as {connection?: {saveData?: boolean}}).connection?.saveData;
}

function idle(): Promise<void> {
  return new Promise((resolve) => {
    // Safari does not know it
    if (typeof requestIdleCallback === 'function') {
      requestIdleCallback(() => resolve(), {timeout: 2_000});
    } else {
      setTimeout(resolve, 50);
    }
  });
}
