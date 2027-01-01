import {DOCUMENT} from '@angular/common';
import {HttpBackend} from '@angular/common/http';
import {
  ApplicationConfig,
  CSP_NONCE,
  REQUEST_CONTEXT,
  inject,
  mergeApplicationConfig,
  provideAppInitializer,
} from '@angular/core';
import {RenderMode, ServerRoute, provideServerRendering, withRoutes} from '@angular/ssr';

import {appConfig} from './app.config';
import {ServerHttpBackend} from './server-http-backend';

export const serverRoutes: ServerRoute[] = [
  {
    path: 'public/**',
    renderMode: RenderMode.Server,
  },
  {
    path: 'auth/oauth2/**',
    renderMode: RenderMode.Client,
  },
  {
    path: 'auth/**',
    renderMode: RenderMode.Server,
  },
  {
    path: 'not-found',
    renderMode: RenderMode.Server,
  },
  {
    path: '',
    renderMode: RenderMode.Server,
  },
  {
    path: '**',
    renderMode: RenderMode.Client,
  },
];

const serverConfig: ApplicationConfig = {
  providers: [
    {
      provide: CSP_NONCE,
      useFactory: () => (inject(REQUEST_CONTEXT) as {nonce?: string} | null)?.nonce ?? null,
    },
    provideAppInitializer(() => {
      // Angular adds the nonce to the replay bootstrap, but the CLI embeds its
      // dispatch script in the initial document before Angular starts.
      const nonce = inject(CSP_NONCE);
      if (nonce) {
        inject(DOCUMENT).getElementById('ng-event-dispatch-contract')?.setAttribute('nonce', nonce);
      }
    }),
    provideServerRendering(withRoutes(serverRoutes)),
    {provide: HttpBackend, useClass: ServerHttpBackend},
  ],
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
