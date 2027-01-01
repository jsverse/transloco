import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterLink, Routes } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import {
  provideTransloco,
  translocoConfig,
  TranslocoService,
} from '@jsverse/transloco';

import { MockedLoader, providersMock } from '../../src/lib/tests/mocks';

import {
  extractLangFromUrl,
  localizeCommands,
  localizeUrl,
  provideTranslocoRouteLocalization,
  TranslocoLocalizedRouter,
  translocoLangGuard,
  TranslocoRouteLocalizationConfig,
} from './route-localization';
import { TranslocoLocalizePipe } from './transloco-localize.pipe';
import { TranslocoRouterLinkDirective } from './transloco-router-link.directive';

const langs = ['en', 'es'];

@Component({ template: 'home' })
class HomePage {}

@Component({ template: 'gallery' })
class GalleryPage {}

@Component({
  template: `
    <a id="directive" [translocoRouterLink]="['/gallery']">Gallery</a>
    <a
      id="directive-params"
      [translocoRouterLink]="['/gallery']"
      [queryParams]="{ sort: 'asc' }"
      fragment="top"
      >Gallery sorted</a
    >
    <a id="directive-relative" [translocoRouterLink]="['gallery']">Relative</a>
    <a id="pipe" [routerLink]="['/gallery'] | translocoLocalize">Pipe</a>
    <a id="pipe-lang" [routerLink]="['/gallery'] | translocoLocalize: 'es'">
      Pipe es
    </a>
  `,
  imports: [RouterLink, TranslocoRouterLinkDirective, TranslocoLocalizePipe],
})
class LinksPage {}

const routes: Routes = [
  {
    path: ':lang',
    canActivate: [translocoLangGuard],
    children: [
      { path: '', component: HomePage },
      { path: 'gallery', component: GalleryPage },
      { path: 'links', component: LinksPage },
    ],
  },
  { path: '**', redirectTo: '' },
];

async function setup(
  config?: TranslocoRouteLocalizationConfig,
  appRoutes: Routes = routes,
) {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      providersMock,
      provideRouter(appRoutes),
      ...(config ? [provideTranslocoRouteLocalization(config)] : []),
    ],
  });

  const harness = await RouterTestingHarness.create();

  return {
    harness,
    router: TestBed.inject(Router),
    transloco: TestBed.inject(TranslocoService),
    localizedRouter: TestBed.inject(TranslocoLocalizedRouter),
  };
}

describe('extractLangFromUrl', () => {
  it(`GIVEN a URL whose first segment is an available language
      WHEN the language is extracted
      THEN it returns that language, ignoring query and fragment`, () => {
    expect(extractLangFromUrl('/es/gallery?sort=asc#top', langs)).toBe('es');
  });

  it(`GIVEN a URL whose first segment is a page, or no segment at all
      WHEN the language is extracted
      THEN it returns null`, () => {
    expect(extractLangFromUrl('/gallery', langs)).toBeNull();
    expect(extractLangFromUrl('/', langs)).toBeNull();
  });
});

describe('localizeUrl', () => {
  it(`GIVEN a URL without a language prefix
      WHEN it is localized
      THEN the prefix is inserted and query and fragment are preserved`, () => {
    expect(localizeUrl('/gallery?sort=asc#top', 'es', langs)).toBe(
      '/es/gallery?sort=asc#top',
    );
    expect(localizeUrl('/', 'es', langs)).toBe('/es');
  });

  it(`GIVEN a URL with a language prefix
      WHEN it is localized to another language
      THEN the prefix is replaced, not stacked`, () => {
    expect(localizeUrl('/en/gallery', 'es', langs)).toBe('/es/gallery');
  });

  it(`GIVEN hideDefaultLang
      WHEN a URL is localized to the default language
      THEN the prefix is removed, while other languages keep theirs`, () => {
    const options = { hideDefaultLang: true, defaultLang: 'en' };

    expect(localizeUrl('/en/gallery', 'en', langs, options)).toBe('/gallery');
    expect(localizeUrl('/gallery', 'es', langs, options)).toBe('/es/gallery');
  });
});

describe('localizeCommands', () => {
  it(`GIVEN absolute commands, with or without an existing prefix
      WHEN they are localized
      THEN the first command carries the target language`, () => {
    expect(localizeCommands(['/gallery'], 'es', langs)).toEqual([
      '/es/gallery',
    ]);
    expect(localizeCommands(['/en/gallery', 42], 'es', langs)).toEqual([
      '/es/gallery',
      42,
    ]);
    expect(localizeCommands('/gallery', 'es', langs)).toBe('/es/gallery');
  });

  it(`GIVEN relative commands or null
      WHEN they are localized
      THEN they pass through unchanged`, () => {
    expect(localizeCommands(['gallery'], 'es', langs)).toEqual(['gallery']);
    expect(localizeCommands(['../gallery'], 'es', langs)).toEqual([
      '../gallery',
    ]);
    expect(localizeCommands(null, 'es', langs)).toBeNull();
    expect(localizeCommands(undefined, 'es', langs)).toBeUndefined();
  });
});

describe('translocoLangGuard', () => {
  it(`GIVEN a deep link with a language prefix
      WHEN it is navigated to
      THEN that language becomes active and navigation continues`, async () => {
    const { harness, router, transloco } = await setup();

    await harness.navigateByUrl('/es/gallery');

    expect(router.url).toBe('/es/gallery');
    expect(transloco.getActiveLang()).toBe('es');
  });

  it(`GIVEN a URL without a language prefix
      WHEN it is navigated to
      THEN it redirects to the same page under the active language`, async () => {
    const { harness, router } = await setup();

    await harness.navigateByUrl('/gallery');

    expect(router.url).toBe('/en/gallery');
  });

  it(`GIVEN a stored/active language that differs from the default
      WHEN a prefix-less URL is navigated to
      THEN it redirects under the active language, not the default`, async () => {
    const { harness, router, transloco } = await setup();
    transloco.setActiveLang('es');

    await harness.navigateByUrl('/gallery');

    expect(router.url).toBe('/es/gallery');
  });

  it(`GIVEN hideDefaultLang and an unprefixed route for the default language
      WHEN a default-language prefixed URL is navigated to
      THEN it redirects to the canonical unprefixed URL`, async () => {
    const { harness, router, transloco } = await setup(
      { hideDefaultLang: true },
      [
        {
          path: ':lang',
          canActivate: [translocoLangGuard],
          children: [{ path: 'gallery', component: GalleryPage }],
        },
        { path: 'gallery', component: GalleryPage },
      ],
    );

    await harness.navigateByUrl('/en/gallery');

    expect(router.url).toBe('/gallery');
    expect(transloco.getActiveLang()).toBe('en');
  });

  it(`GIVEN a custom param name
      WHEN a prefixed URL is navigated to
      THEN the language is read from that param`, async () => {
    const { harness, transloco } = await setup({ paramName: 'locale' }, [
      {
        path: ':locale',
        canActivate: [translocoLangGuard],
        children: [{ path: 'gallery', component: GalleryPage }],
      },
    ]);

    await harness.navigateByUrl('/es/gallery');

    expect(transloco.getActiveLang()).toBe('es');
  });
});

describe('TranslocoLocalizedRouter', () => {
  it(`GIVEN availableLangs in the { id, label } form
      WHEN the available languages are read
      THEN their ids are used as the URL prefixes`, async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideTransloco({
          config: translocoConfig({
            availableLangs: [
              { id: 'en', label: 'English' },
              { id: 'es', label: 'Spanish' },
            ],
            defaultLang: 'en',
          }),
          loader: MockedLoader,
        }),
        provideRouter(routes),
      ],
    });

    expect(TestBed.inject(TranslocoLocalizedRouter).availableLangs).toEqual(
      langs,
    );
  });

  it(`GIVEN a localized URL with query params and a fragment
      WHEN the language is switched
      THEN only the prefix changes and the new language is active`, async () => {
    const { harness, router, transloco, localizedRouter } = await setup();
    await harness.navigateByUrl('/en/gallery?sort=asc#top');

    await localizedRouter.switchLang('es');

    expect(router.url).toBe('/es/gallery?sort=asc#top');
    expect(transloco.getActiveLang()).toBe('es');
  });

  it(`GIVEN a language that is not available
      WHEN it is switched to
      THEN nothing navigates and the active language is untouched`, async () => {
    const { harness, router, transloco, localizedRouter } = await setup();
    await harness.navigateByUrl('/en/gallery');

    await expect(localizedRouter.switchLang('xx')).resolves.toBe(false);

    expect(router.url).toBe('/en/gallery');
    expect(transloco.getActiveLang()).toBe('en');
  });
});

describe('TranslocoRouterLinkDirective and TranslocoLocalizePipe', () => {
  it(`GIVEN links declared without a language prefix
      WHEN the page renders
      THEN their hrefs carry the active language, with query params and
           fragment preserved and relative links left alone`, async () => {
    const { harness } = await setup();
    await harness.navigateByUrl('/en/links');
    harness.detectChanges();

    const href = (id: string) =>
      harness.routeNativeElement?.querySelector(`#${id}`)?.getAttribute('href');

    expect(href('directive')).toBe('/en/gallery');
    expect(href('directive-params')).toBe('/en/gallery?sort=asc#top');
    // Relative commands resolve against the current (already prefixed) route.
    expect(href('directive-relative')).toBe('/en/links/gallery');
    expect(href('pipe')).toBe('/en/gallery');
    expect(href('pipe-lang')).toBe('/es/gallery');
  });

  it(`GIVEN rendered localized links
      WHEN the active language changes without a navigation
      THEN directive and pipe hrefs follow, the explicit-language pipe
           stays put`, async () => {
    const { harness, transloco } = await setup();
    await harness.navigateByUrl('/en/links');
    harness.detectChanges();

    transloco.setActiveLang('es');
    harness.detectChanges();
    // RouterLink applies its href reactively after its input changes
    // during a change-detection pass, so settle one more pass.
    harness.detectChanges();

    const href = (id: string) =>
      harness.routeNativeElement?.querySelector(`#${id}`)?.getAttribute('href');

    expect(href('directive')).toBe('/es/gallery');
    expect(href('pipe')).toBe('/es/gallery');
    expect(href('pipe-lang')).toBe('/es/gallery');
  });
});
