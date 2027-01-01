# Persist Language (`@jsverse/transloco-persist-lang`)

Saves the active language in the browser and restores it on the next visit. Every option: [Persist Language](https://jsverse.gitbook.io/transloco/plugins-and-extensions/persist-lang).

```typescript
import { provideTranslocoPersistLang } from '@jsverse/transloco-persist-lang';

// root providers, next to provideTransloco()
provideTranslocoPersistLang({
  storage: { useValue: localStorage },
});
```

## Choosing the initial language

By default it's the saved language, or else `defaultLang`. To start from the browser's language, pass `getLangFn`:

```typescript
import { GetLangParams } from '@jsverse/transloco-persist-lang';

export function getLangFn({ cachedLang, browserLang, defaultLang }: GetLangParams) {
  const supported = ['en', 'es'];

  return cachedLang ?? supported.find((lang) => lang === browserLang) ?? defaultLang;
}
```

Never return `browserLang` unchecked: a language that isn't in `availableLangs` leaves the app untranslated.

## SSR

Use `cookiesStorage()` from the same package: `storage: { useValue: cookiesStorage() }`. The reason is only that `localStorage` in the providers throws a `ReferenceError` on a server whose Node.js has no such global, while `cookiesStorage()` touches `document.cookie` only when it's used.

**The plugin doesn't read the cookie on the server.** It does nothing there, so the server renders `defaultLang` and the browser then switches to the saved language. To render the right language on the server, read the cookie from the request yourself (it's named `translocoLang` unless you set `storageKey`) and call `setActiveLang()` before rendering.

`TranslocoPersistLangService.clear()` has no effect with `cookiesStorage()`, whose `removeItem()` is empty.

Anti-pattern: a hand-written service that mirrors the language to `localStorage`.
