# Testing & SSR

## Unit tests

Use `TranslocoTestingModule` instead of mocking `TranslocoService`, so that the real directive, pipe and scope handling run. Share one factory between the specs:

```typescript
// transloco-testing.module.ts
import { TranslocoTestingModule, TranslocoTestingOptions } from '@jsverse/transloco';

import en from '../../public/i18n/en.json';
import es from '../../public/i18n/es.json';

export function getTranslocoModule(options: TranslocoTestingOptions = {}) {
  const { langs, translocoConfig, ...rest } = options;

  return TranslocoTestingModule.forRoot({
    langs: { en, es, ...langs },
    translocoConfig: {
      availableLangs: ['en', 'es'],
      defaultLang: 'en',
      ...translocoConfig,
    },
    preloadLangs: true,
    ...rest,
  });
}
```

```typescript
TestBed.configureTestingModule({
  imports: [HomeComponent, getTranslocoModule()],
});
```

- Keep `preloadLangs: true`, so that translations are there on the first `detectChanges()`.
- A scope is one more entry in `langs`, keyed `<scope>/<lang>`: `getTranslocoModule({ langs: { 'todos/en': todosEn } })`. Don't add it to `availableLangs`.
- Missing-key warnings are off in the testing module. Pass `translocoConfig: { missingHandler: { logMissingKey: true } }` to see them.
- On v9, code that calls the standalone `translate()` needs `provideGlobalTranslateFn()` in the TestBed's providers too.
- jsdom doesn't implement `innerText`, which the attribute directive (`transloco="key"`) writes to, so its text looks empty in Jest or Vitest. Alias `innerText` to `textContent` in the test setup.
- Importing the JSON files needs `resolveJsonModule` and `esModuleInterop` in the tsconfig.

Details: [Unit Testing](https://jsverse.gitbook.io/transloco/advanced-features/unit-testing).

## SSR

**Standalone functions (v9).** Keep `provideGlobalTranslateFn()`. On the server it's a no-op, so no state leaks between requests, and `translate()` returns `''` while rendering there; in the browser it works as usual. Only multi-instance micro-frontends should omit it.

**Text that must be in the server's HTML.** Use the template APIs, `translateSignal()` or an injected `TranslocoService`, never the standalone functions. On v8 those share one module-level service between concurrent requests, so they can answer in another user's language.

**Loader URL.** The server has to be able to fetch the translation files. With its `ssr` option, `ng add @jsverse/transloco` prefixes the generated loader's URL with `${environment.baseUrl}`; without it, the URL is relative to the origin. After using the option, check that:

- the generated loader imports `environment`, as the schematic may leave the import out;
- the environment files exist and have a `baseUrl` with the right origin for each environment. The schematic only adds `baseUrl` to files already in `src/environments/`, a folder that new Angular CLI projects don't have.

**Browser globals.** `localStorage` in a provider's `useValue` is evaluated on the server too. See the persist-lang and persist-translations references of **transloco-plugins**.

The [SSR Support](https://jsverse.gitbook.io/transloco/advanced-features/ssr-support) docs page is marked as out of date; prefer the rules above.
