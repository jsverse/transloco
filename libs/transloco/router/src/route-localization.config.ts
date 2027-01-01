import { inject, InjectionToken } from '@angular/core';

/**
 * Options for {@link provideTranslocoRouteLocalization}.
 *
 * Route localization keeps the active language as the first URL segment
 * (`/en/gallery`, `/es/gallery`), so a URL alone is enough to know which
 * language to render - for deep links, sharing and SSR. The pieces that
 * implement it are {@link translocoLangGuard} (URL -> active language),
 * {@link TranslocoRouterLinkDirective} / {@link TranslocoLocalizePipe}
 * (links that carry the prefix without every component injecting the
 * current language) and {@link TranslocoLocalizedRouter} (programmatic
 * navigation and language switching that preserve the rest of the URL).
 */
export interface TranslocoRouteLocalizationConfig {
  /**
   * Name of the route parameter that holds the language, i.e. the `:lang`
   * segment in `{ path: ':lang', canActivate: [translocoLangGuard], ... }`.
   *
   * @default 'lang'
   */
  paramName?: string;

  /**
   * Languages that may appear as the URL prefix. When omitted, the list is
   * read from `TranslocoService.getAvailableLangs()` (both the `string[]`
   * and the `{ id, label }[]` forms are understood), falling back to just
   * the default language when `availableLangs` isn't configured either.
   * Configuring `availableLangs` in `provideTransloco` is recommended: it
   * is what lets the guard tell `/es/gallery` (a language) apart from
   * `/gallery` (a page that is missing its prefix).
   */
  availableLangs?: string[];

  /**
   * When `true`, the default language is served without a prefix
   * (`/gallery` instead of `/en/gallery`) and a prefixed default-language
   * URL is redirected to the unprefixed one, so each page keeps a single
   * canonical URL. Other languages always keep their prefix.
   *
   * Note this needs a route shape that can match both forms (e.g. an
   * optional-prefix matcher or two route entries); with a plain
   * `{ path: ':lang', children: [...] }` wrapper every URL must carry a
   * prefix, so leave this off there.
   *
   * @default false
   */
  hideDefaultLang?: boolean;
}

export const TRANSLOCO_ROUTE_LOCALIZATION_CONFIG =
  /* @__PURE__ */ new InjectionToken<TranslocoRouteLocalizationConfig>(
    typeof ngDevMode !== 'undefined' && ngDevMode
      ? 'TRANSLOCO_ROUTE_LOCALIZATION_CONFIG'
      : '',
    { factory: () => ({}) },
  );

/** Resolves the provided `TRANSLOCO_ROUTE_LOCALIZATION_CONFIG`. */
export function injectRouteLocalizationConfig() {
  return inject(TRANSLOCO_ROUTE_LOCALIZATION_CONFIG);
}
