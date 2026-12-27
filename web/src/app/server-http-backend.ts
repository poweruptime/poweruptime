import {
  FetchBackend,
  HttpBackend,
  HttpEvent,
  HttpParams,
  HttpRequest,
  HttpResponse,
} from '@angular/common/http';
import {Injectable, inject} from '@angular/core';

import {Observable, catchError, from, map, of} from 'rxjs';

import {readFile} from 'node:fs/promises';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

import {BACKEND_API_URL, environment} from '@app/util';

import {sanitize} from '../server/sanitize-html/sanitize';

const BROWSER_FILES = join(dirname(fileURLToPath(import.meta.url)), '../browser');

/**
 * Relative addresses lead to the public address of the site, and the server cannot count on reaching itself there.
 * So it reads its own files from the disk, sanitizes HTML itself and asks the backend directly.
 */
@Injectable()
export class ServerHttpBackend implements HttpBackend {
  private readonly fetchBackend = inject(FetchBackend);

  handle(request: HttpRequest<unknown>): Observable<HttpEvent<unknown>> {
    // Angular has already made relative addresses absolute
    const {pathname, search} = new URL(request.urlWithParams);

    if (pathname.startsWith(`${BACKEND_API_URL}/`)) {
      return this.fetchBackend.handle(
        request.clone({
          url: `${environment.backendHost}${pathname}${search}`,
          params: new HttpParams(),
        }),
      );
    }

    if (pathname === '/bff/v1/sanitize/html') {
      const {html} = request.body as {html: string};
      return of(new HttpResponse({body: {html: sanitize(html)}, url: request.url}));
    }

    if (pathname.startsWith('/assets/')) {
      return from(readFile(join(BROWSER_FILES, pathname), 'utf8')).pipe(
        map(
          (text) =>
            new HttpResponse({
              body: request.responseType === 'json' ? JSON.parse(text) : text,
              url: request.url,
            }),
        ),
        // The development server has no such folder, but answers the request itself
        catchError(() => this.fetchBackend.handle(request)),
      );
    }

    return this.fetchBackend.handle(request);
  }
}
