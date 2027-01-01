import {
  EnvironmentProviders,
  Injectable,
  Provider,
  inject,
  makeEnvironmentProviders,
} from '@angular/core';
import {
  ActivatedRouteSnapshot,
  CanActivateFn,
  NavigationExtras,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';

import { TranslocoService } from '@jsverse/transloco';

import {
  injectRouteLocalizationConfig,
  TRANSLOCO_ROUTE_LOCALIZATION_CONFIG,
  TranslocoRouteLocalizationConfig,
} from './route-localization.config';

export type { TranslocoRouteLocalizationConfig } from './route-localization.config';

/** Options accepted by the pure URL helpers below. */
export interface LocalizeUrlOptions {
  /** See {@link TranslocoRouteLocalizationConfig.hideDefaultLang}. */
  hideDefaultLang?: boolean;
  /** The language `hideDefaultLang` applies to. */
  defaultLang?: string;
}

/**
 * The language prefix of a URL, or `null` when the first segment isn't one
 * of `availableLangs` (so `/gallery` has no language, `/es/gallery` is
 * `es`). Query string and fragment are ignored. Pure and framework-free,
 * for use in custom guards, resolvers and SSR code.
 */
export function extractLangFromUrl(
  url: string,
  availableLangs: readonly string[],
): string | null {
  const [firstSegment] = url.split(/[?#]/, 1)[0].split('/').filter(Boolean);

  return firstSegment && availableLangs.includes(firstSegment)
    ? firstSegment
    : null;
}

/**
 * Returns `url` with `lang` as its first segment: an existing language
 * prefix (any of `availableLangs`) is replaced, a missing one is inserted,
 * and the rest of the path, the query string and the fragment are kept
 * untouched. With `hideDefaultLang`, localizing to the default language
 * removes the prefix instead.
 *
 * @example
 * localizeUrl('/gallery?sort=asc#top', 'es', ['en', 'es'])
 * // '/es/gallery?sort=asc#top'
 * localizeUrl('/en/gallery', 'es', ['en', 'es']) // '/es/gallery'
 * localizeUrl('/', 'es', ['en', 'es']) // '/es'
 */
export function localizeUrl(
  url: string,
  lang: string,
  availableLangs: readonly string[],
  options: LocalizeUrlOptions = {},
): string {
  const suffixStart = url.search(/[?#]/);
  const path = suffixStart === -1 ? url : url.slice(0, suffixStart);
  const suffix = suffixStart === -1 ? '' : url.slice(suffixStart);
  const segments = path.split('/').filter(Boolean);

  if (segments.length && availableLangs.includes(segments[0])) {
    segments.shift();
  }

  const hidePrefix = options.hideDefaultLang && lang === options.defaultLang;
  const localized = hidePrefix ? segments : [lang, ...segments];

  return `/${localized.join('/')}${suffix}`;
}

/**
 * The `routerLink` commands form of {@link localizeUrl}: absolute commands
 * (`['/gallery']`, `['/', 'gallery']`, `'/gallery'`) get the language
 * prefix, an existing prefix is replaced, and matrix parameters on the
 * first segment are left alone. Relative commands (`['gallery']`,
 * `['../gallery']`) are returned unchanged - they resolve against the
 * current route, which already carries the prefix - as are `null` /
 * `undefined`, which disable a `routerLink`.
 */
export function localizeCommands(
  commands: string | readonly any[] | null | undefined,
  lang: string,
  availableLangs: readonly string[],
  options: LocalizeUrlOptions = {},
): string | any[] | null | undefined {
  if (commands == null) {
    return commands;
  }

  if (typeof commands === 'string') {
    return commands.startsWith('/')
      ? localizeUrl(commands, lang, availableLangs, options)
      : commands;
  }

  const [first, ...rest] = commands;
  if (typeof first !== 'string' || !first.startsWith('/')) {
    return [...commands];
  }

  // Split '/en/gallery' into its segments so the prefix logic is shared
  // with the string form; remaining commands (ids, matrix params) are
  // appended untouched.
  const localizedFirst = localizeUrl(first, lang, availableLangs, options);

  return [localizedFirst, ...rest];
}

/**
 * Programmatic side of route localization: localize a URL/commands for the
 * active (or a given) language, read the language back out of a URL, and
 * switch language by navigating to the same page under the new prefix.
 *
 * Works without any setup beyond `provideTransloco` - the config token
 * falls back to `{}` - and {@link provideTranslocoRouteLocalization} only
 * overrides the defaults.
 */
@Injectable({ providedIn: 'root' })
export class TranslocoLocalizedRouter {
  private readonly transloco = inject(TranslocoService);
  private readonly router = inject(Router);
  private readonly config = injectRouteLocalizationConfig();

  /** Languages that may prefix a URL, per the config / `availableLangs`. */
  get availableLangs(): string[] {
    if (this.config.availableLangs?.length) {
      return this.config.availableLangs;
    }

    const available = this.transloco.getAvailableLangs();
    const ids = available.map((lang) =>
      typeof lang === 'string' ? lang : lang.id,
    );

    return ids.length ? ids : [this.transloco.getDefaultLang()];
  }

  /** Whether `lang` is a language that may prefix a URL. */
  isAvailableLang(lang: string | null | undefined): lang is string {
    return !!lang && this.availableLangs.includes(lang);
  }

  /** The language prefix of `url` (the current URL by default), if any. */
  langFromUrl(url: string = this.router.url): string | null {
    return extractLangFromUrl(url, this.availableLangs);
  }

  /** `url` localized to `lang` (the active language by default). */
  localizeUrl(url: string, lang: string = this.transloco.getActiveLang()) {
    return localizeUrl(url, lang, this.availableLangs, this.urlOptions);
  }

  /** `commands` localized to `lang` (the active language by default). */
  localizeCommands(
    commands: string | readonly any[] | null | undefined,
    lang: string = this.transloco.getActiveLang(),
  ) {
    return localizeCommands(
      commands,
      lang,
      this.availableLangs,
      this.urlOptions,
    );
  }

  /**
   * Navigates to the current page under `lang`'s prefix, preserving the
   * rest of the path, query params and fragment, and activates `lang`.
   * The guard would activate it from the URL anyway; doing it here too
   * keeps the language correct even on routes the guard isn't attached to.
   *
   * Resolves to `false` without navigating when `lang` isn't an available
   * language. Navigating to the URL already shown still activates the
   * language (e.g. when only the prefix was missing).
   */
  switchLang(lang: string, extras: NavigationExtras = {}): Promise<boolean> {
    if (!this.isAvailableLang(lang)) {
      return Promise.resolve(false);
    }

    this.transloco.setActiveLang(lang);

    // The localized URL already carries the current query string and
    // fragment, so a plain navigateByUrl preserves both.
    return this.router.navigateByUrl(
      this.localizeUrl(this.router.url, lang),
      extras,
    );
  }

  private get urlOptions(): LocalizeUrlOptions {
    return {
      hideDefaultLang: this.config.hideDefaultLang,
      defaultLang: this.transloco.getDefaultLang(),
    };
  }
}

/**
 * Keeps the active language in sync with the `:lang` URL prefix.
 *
 * Attach it to a wrapper route and put the app's routes under it:
 *
 * @example
 * // app.config.ts
 * providers: [
 *   provideTransloco({
 *     config: translocoConfig({
 *       availableLangs: ['en', 'es'],
 *       defaultLang: 'en',
 *     }),
 *     loader: TranslocoHttpLoader,
 *   }),
 *   provideRouter(routes),
 * ]
 *
 * // app.routes.ts
 * export const routes: Routes = [
 *   {
 *     path: ':lang',
 *     canActivate: [translocoLangGuard],
 *     children: [
 *       { path: '', loadComponent: () => import('./home/home.page') },
 *       { path: 'gallery', loadComponent: () => import('./gallery/gallery.page') },
 *     ],
 *   },
 *   { path: '**', redirectTo: '' },
 * ];
 *
 * Behaviour:
 * - `/es/gallery` activates `es` (the URL is the source of truth, which is
 *   what makes deep links, sharing and SSR render in the right language)
 *   and lets navigation continue.
 * - `/gallery` - no prefix, so `gallery` lands in the `:lang` param -
 *   redirects to the same URL under the active language's prefix
 *   (`/en/gallery` by default). A first segment that isn't a configured
 *   language is always treated as a page path missing its prefix, never
 *   as a bad language to strip, since the two are indistinguishable.
 *   Combined with
 *   `@jsverse/transloco-persist-lang`, the stored language is what a
 *   prefix-less URL redirects to, while a prefixed URL always wins over
 *   the stored one.
 * - With `hideDefaultLang`, `/en/gallery` redirects to `/gallery` so the
 *   default language keeps one canonical, unprefixed URL.
 */
export const translocoLangGuard: CanActivateFn = (
  route: ActivatedRouteSnapshot,
  state: RouterStateSnapshot,
): boolean | UrlTree => {
  const transloco = inject(TranslocoService);
  const router = inject(Router);
  const localizedRouter = inject(TranslocoLocalizedRouter);
  const config = injectRouteLocalizationConfig();
  const param = route.paramMap.get(config.paramName ?? 'lang');

  if (localizedRouter.isAvailableLang(param)) {
    if (config.hideDefaultLang && param === transloco.getDefaultLang()) {
      return router.parseUrl(localizedRouter.localizeUrl(state.url, param));
    }

    if (param !== transloco.getActiveLang()) {
      transloco.setActiveLang(param);
    }

    return true;
  }

  const target = localizedRouter.localizeUrl(state.url);

  // Never redirect a URL onto itself: that would loop forever if the
  // active language somehow isn't in the available list.
  return target === state.url ? true : router.parseUrl(target);
};

/**
 * Overrides the route-localization defaults (see
 * {@link TranslocoRouteLocalizationConfig}). Optional: the guard, the link
 * directive, the pipe and {@link TranslocoLocalizedRouter} all work with
 * the defaults (`:lang` param, languages from `availableLangs`, default
 * language prefixed like any other) when this isn't provided.
 */
export function provideTranslocoRouteLocalization(
  config: TranslocoRouteLocalizationConfig = {},
): EnvironmentProviders {
  const providers: Provider[] = [
    {
      provide: TRANSLOCO_ROUTE_LOCALIZATION_CONFIG,
      useValue: config,
    },
  ];

  return makeEnvironmentProviders(providers);
}
