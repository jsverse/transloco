# Persist Translations (`@jsverse/transloco-persist-translations`)

Keeps loaded translation files in browser storage, so later visits don't request them again. Every option: [Persist Translations](https://jsverse.gitbook.io/transloco/plugins-and-extensions/persist-translations).

```typescript
import { provideTransloco } from '@jsverse/transloco';
import { provideTranslocoPersistTranslations } from '@jsverse/transloco-persist-translations';

providers: [
  provideTransloco({ config }), // no loader here
  provideTranslocoPersistTranslations({
    loader: TranslocoHttpLoader,
    storage: { useValue: localStorage },
    ttl: 24 * 60 * 60 * 1000, // one day, in milliseconds
  }),
];
```

`storage` can also be asynchronous, such as `localforage` over IndexedDB: anything with `getItem`, `setItem` and `removeItem`, where `getItem` may return a value, a Promise or an Observable.

## Rules

- **Give the loader to this plugin only** (SSR is the exception, see below). `provideTransloco({ loader })` provides the same `TRANSLOCO_LOADER` token and the last one wins, so with both, the cache may be silently bypassed.
- **Always pass `ttl`, in milliseconds.** The library's default is only about 86 seconds, so without it nearly every visit downloads the files again.
- `ttl` is checked when the app starts, not while it runs.
- Users keep the old texts after a deployment until `ttl` expires. Put a release version in `storageKey` when new texts must show up immediately.
- The wrapped loader is called with the language path only. A loader that relies on its second argument (`data.scope`) must take the scope from the path (`'<scope>/<lang>'`) instead.
- With SSR, `useValue: localStorage` in providers that the server also evaluates throws where Node.js has no such global. Keep `provideTransloco({ config, loader: TranslocoHttpLoader })` in the shared app config for the server, and add this plugin only in the browser's `main.ts`, merged **after** the shared config so that it wins there.

## Clearing the cache

The class isn't provided under its own token, so `inject(TranslocoPersistTranslations)` throws a `NullInjectorError`. Inject the loader:

```typescript
import { TRANSLOCO_LOADER } from '@jsverse/transloco';
import { TranslocoPersistTranslations } from '@jsverse/transloco-persist-translations';

export class SettingsComponent {
  private persisted = inject(TRANSLOCO_LOADER) as TranslocoPersistTranslations;

  clearTranslations() {
    this.persisted.clearCache();
  }
}
```

This clears the storage. Languages that `TranslocoService` has already loaded stay in memory until the page reloads.
