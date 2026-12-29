---
name: transloco-core
description: Generates idiomatic Angular code using @jsverse/transloco, the i18n library for Angular. Trigger when adding or editing translations, choosing between translate()/selectTranslate()/signals, using the *transloco structural directive, transloco pipe, or attribute directive, configuring TranslocoService or provideTransloco(), setting up scopes/lazy-loaded translation files, translating route titles, or writing tests for components that use Transloco.
license: MIT
metadata:
  author: Transloco maintainers
  version: '1.0'
---

# Transloco Core

Transloco (`@jsverse/transloco`) is the i18n library for Angular. This skill holds the decision rules and gotchas; the full API reference is the [Transloco docs](https://jsverse.gitbook.io/transloco/).

Sibling skills:

- **transloco-plugins**: locale formatting, ICU messages, persisting the language or translations, preloading, and `transloco validate` / `optimize` / `scoped-libs`.
- **transloco-keys-manager**: `transloco extract` / `find` and the `transloco.config.ts` global config.
- **transloco-migration**: upgrading between majors, or moving from ngx-translate or Angular's built-in i18n.

## 1. Check the installed version first

Read `@jsverse/transloco` and `@angular/core` in `package.json` before generating code.

| Transloco | Angular | Status |
| --- | --- | --- |
| 8.x | `>=16` (no upper bound) | Stable (`latest`). The default choice, on Angular 20+ too. |
| 9.x | `>=20` | Prerelease, published under the `next` dist-tag. Opt-in. |

Minimum versions of the APIs this skill recommends:

| API | Since | Before that |
| --- | --- | --- |
| `prefix` / `translocoPrefix` | 7.1 | `read` / `translocoRead`, deprecated in 7.1 and removed in 9 |
| `translateSignal()`, `translateObjectSignal()` | 7.6 | `selectTranslate()`, `selectTranslateObject()` |
| `TranslocoService.activeLang` signal | 8.3 | `langChanges$`, `getActiveLang()` |
| `provideGlobalTranslateFn()` | 9 | Doesn't exist and isn't needed |
| `provideTranslocoTitleStrategy()` from `@jsverse/transloco/router` | 9 | Translate the title yourself |

Rules:

- New project, or no version to be found: use the stable v8 API unless the user asks for v9.
- Don't use a 9+ API unless `package.json` has a 9.x version (prereleases included) or the user asked to upgrade.
- `@ngneat/transloco*` is the old, unmaintained scope; `@jsverse` starts at 7.0. Suggest moving to `@jsverse/transloco` (see **transloco-migration**) instead of adding new code against the old packages.

## 2. Choose the translation API

- **`translateSignal()` / `translateObjectSignal()`**: default in signal-based components. They load the file if needed and follow the active language.
- **`service.selectTranslate()` / `selectTranslateObject()`**: the Observable equivalents, for RxJS code.
- **`service.translate()` / `translateObject()`**: synchronous, so only for code that runs once the language is loaded, such as event handlers. They don't load anything and don't update on a language change.
- **Standalone `translate()` / `translateObject()`**: only for code outside Angular's DI. The same "already loaded" rule applies. On v9 they need `provideGlobalTranslateFn()` in the root providers.

`service.translate()` for a key that isn't loaded goes through the missing handler, which by default **returns the key itself** and, in dev mode, logs `Missing translation for '<key>'`. So raw keys on screen usually mean a synchronous call that ran too early. The standalone `translate()` returning `''` is a different, v9-only situation: `provideGlobalTranslateFn()` hasn't run, or the code is rendering on the server.

`provideGlobalTranslateFn()`: keep it in SSR apps, where it does nothing on the server and wires the functions up in the browser. Omit it only in multi-instance micro-frontends, where the instances share one module-level service and the last one wins. Inject `TranslocoService` in that setup, and for any text that must render on the server.

## 3. Choose the template API

- **`*transloco="let t"`**: the default. One subscription per template and memoized `t()` calls.
- **`transloco` pipe**: for one or two bindings in a template. Every usage is its own subscription, so don't repeat it across a template.
- **`transloco="key"` attribute**: for static text in a single element.

Snippets, inputs and gotchas of the template, service and signal APIs: [references/template-apis.md](references/template-apis.md).

## 4. Read the reference for the task

- [references/config.md](references/config.md): a minimal `provideTransloco()` setup and when to turn on each opt-in option.
- [references/scopes-and-loaders.md](references/scopes-and-loaders.md): lazy-loaded scopes, inline loaders, several languages at once, loading templates, custom handlers and transpilers.
- [references/testing-and-ssr.md](references/testing-and-ssr.md): `TranslocoTestingModule`, and what changes on the server.

## 5. Anti-patterns

- A synchronous `translate()` in a field initializer or constructor. Use `translateSignal()` or `selectTranslate()`.
- A scope that only one feature uses, provided at the root. Provide it in the lazy route or the component.
- `read` / `translocoRead` in new code. Use `prefix` / `translocoPrefix`.
- Removing `provideGlobalTranslateFn()` because the app uses SSR.
- Hand-written date, number or currency formatting, or plural logic. Use the locale and messageformat references of **transloco-plugins**.
- Keeping the keys of every language file in sync by hand. Use `transloco extract` / `find` (**transloco-keys-manager**).
