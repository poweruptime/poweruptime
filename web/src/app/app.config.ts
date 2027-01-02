import {HttpClient, provideHttpClient, withInterceptors} from '@angular/common/http';
import {ApplicationConfig, LOCALE_ID, inject, isDevMode} from '@angular/core';
import {
  provideClientHydration,
  withEventReplay,
  withHttpTransferCacheOptions,
} from '@angular/platform-browser';
import {provideRouter, withComponentInputBinding, withPreloading} from '@angular/router';

import {provideNgxMetaCore} from '@davidlj95/ngx-meta/core';
import {provideNgxMetaOpenGraph} from '@davidlj95/ngx-meta/open-graph';
import {provideNgxMetaStandard} from '@davidlj95/ngx-meta/standard';
import {provideTransloco} from '@jsverse/transloco';
import {cookiesStorage, provideTranslocoPersistLang} from '@jsverse/transloco-persist-lang';
import {provideNgIconLoader, withCaching} from '@ng-icons/core';
import {provideHlmDatePickerConfig} from '@spartan-ng/helm/date-picker';
import {provideHlmSidebarConfig} from '@spartan-ng/helm/sidebar';
import {format} from 'date-fns';
import {de as dateFnsLocale} from 'date-fns/locale/de';
import {provideDfxHelper, withMobileBreakpoint, withWindow} from 'dfx-helper';
import {provideTheme, withThemeStorage} from 'dfx-theme';
import {
  BoldTextTranspiler,
  ItalicTextTranspiler,
  LinkTranspiler,
  provideLinkRenderer,
  provideTranslationMarkupTranspiler,
} from 'dfx-transloco-markup';

import {authInterceptor, backendOfflineInterceptor, mfaInterceptor} from '@app/interceptors';
import {TranslocoHttpLoader} from '@app/services';
import {
  CustomExternalLinkObjectLinkRenderer,
  CustomLinkRenderer,
} from '@app/services/custom-link-renderer.service';

import {ROUTES} from './pages/pages.routes';
import {PreloadPages} from './util/preload-pages';
import {provideTransferableLocalStorageImpl} from './util/transferable-localstorage';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(ROUTES, withComponentInputBinding(), withPreloading(PreloadPages)),
    provideTransferableLocalStorageImpl(),
    provideClientHydration(
      withEventReplay(),
      withHttpTransferCacheOptions({
        // These responses are reused only for hydration, even when HTTP caching is disabled.
        includeNonCacheableRequests: true,
        filter: ({url}) =>
          url.startsWith('/api/v1/public/') ||
          url.startsWith('/assets/') ||
          url === '/bff/v1/sanitize/html',
      }),
    ),
    provideHttpClient(
      withInterceptors([backendOfflineInterceptor, authInterceptor, mfaInterceptor]),
    ),
    provideTheme(withThemeStorage({key: 'pu_theme'})),
    {provide: LOCALE_ID, useValue: 'en-US'},
    provideTransloco({
      config: {
        availableLangs: [
          {id: 'en', label: 'English'},
          {id: 'de', label: 'Deutsch'},
        ],
        defaultLang: 'en',
        prodMode: !isDevMode(),
        reRenderOnLangChange: true,
      },
      loader: TranslocoHttpLoader,
    }),
    provideTranslocoPersistLang({
      storageKey: 'pu_language',
      storage: {
        useValue: cookiesStorage(),
      },
    }),
    provideTranslationMarkupTranspiler(BoldTextTranspiler),
    provideTranslationMarkupTranspiler(ItalicTextTranspiler),
    provideTranslationMarkupTranspiler(LinkTranspiler),
    provideLinkRenderer(CustomLinkRenderer),
    provideLinkRenderer(CustomExternalLinkObjectLinkRenderer),
    provideNgxMetaCore(),
    provideNgxMetaStandard(),
    provideNgxMetaOpenGraph(),
    provideNgIconLoader((name) => {
      const http = inject(HttpClient);
      return http.get(`/assets/icons/${name}.svg`, {responseType: 'text'});
    }, withCaching()),
    provideDfxHelper(withWindow(), withMobileBreakpoint(640)),
    provideHlmDatePickerConfig({
      formatDate: (date: Date) => format(date, 'dd.M.yyyy', {locale: dateFnsLocale}),
    }),
    provideHlmSidebarConfig({
      // Below it the sidebar is an overlay. Wider windows always show it, at least as a column of icons.
      mobileBreakpoint: '767px',
      defaultOpen: typeof window !== 'undefined' && window.innerWidth >= 1440,
      sidebarCookieMaxAge: 60 * 60 * 24 * 365,
      closeMobileSidebarOnMenuButtonClick: true,
    }),
  ],
};
