import {HttpErrorResponse, HttpEvent, HttpHandlerFn, HttpRequest} from '@angular/common/http';
import {inject} from '@angular/core';

import {
  BehaviorSubject,
  Observable,
  catchError,
  filter,
  from,
  switchMap,
  tap,
  throwError,
} from 'rxjs';

import {translate} from '@jsverse/transloco';
import {toast} from '@spartan-ng/brain/sonner';
import {HlmDialogService} from '@spartan-ng/helm/dialog';
import {loggerOf} from 'dfts-helper';

const nextMFACode$ = new BehaviorSubject<string | undefined>(undefined);

export function mfaInterceptor(
  request: HttpRequest<unknown>,
  next: HttpHandlerFn,
): Observable<HttpEvent<unknown>> {
  const lumber = loggerOf('mfaInterceptor');
  const dialog = inject(HlmDialogService);

  return next(request).pipe(
    catchError((error) => {
      if (
        error instanceof HttpErrorResponse &&
        error.status === 403 &&
        error.error?.codeName === 'MFA_CODE_REQUIRED'
      ) {
        // Loaded on demand, otherwise its form and OTP input are part of every page
        return from(import('../components/_dialog/mfa-check-dialog')).pipe(
          catchError((importError) => {
            // After an update the file of an open page no longer exists
            lumber.error('handleMFACodeRequired', 'Could not load the dialog', importError);
            toast.error(translate('mfa.dialog.loadError'), {
              duration: 20000,
              action: {
                label: translate('mfa.dialog.reload'),
                onClick: () => window.location.reload(),
              },
            });
            return throwError(() => error as unknown);
          }),
          switchMap(({MFACheckDialog}) => dialog.open(MFACheckDialog).closed$),
          tap((code) => console.log('MFACheckDialog return value ', code)),
          filter((code): code is string => !!code),
          switchMap((code) => {
            lumber.info('handleMFACodeRequired', 'Code supplied', code);
            nextMFACode$.next(code);

            return next(addMFACode(request, code));
          }),
        );
      }

      return throwError(() => error as unknown);
    }),
  );
}

const addMFACode = (req: HttpRequest<unknown>, code: string): HttpRequest<unknown> =>
  req.clone({
    setHeaders: {
      'X-MFA-Code': code,
    },
  });
