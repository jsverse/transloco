# Scopes, Loaders, Languages & Extension Points

Full reference: [Scope Configuration](https://jsverse.gitbook.io/transloco/advanced-features/lazy-load/scope-configuration), [Inline Loaders](https://jsverse.gitbook.io/transloco/advanced-features/lazy-load/inline-loaders).

## Scopes

A scope is a translation file loaded on demand, `<scope>/<lang>.json`, merged into the active language under the scope's namespace. Scopes follow Angular's DI rules: provide one in the lazy route or the component that uses it, not at the root.

```typescript
import { Routes } from '@angular/router';
import { provideTranslocoScope } from '@jsverse/transloco';

export const TODO_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./todos.component').then((m) => m.TodosComponent),
    providers: [provideTranslocoScope('todos', { scope: 'shared', alias: 'common' })],
  },
];
```

For a single template, use `*transloco="let t; scope: 'todos'"` instead.

The namespace is the `alias`, or else the camel-cased scope name (`admin-page` becomes `adminPage`), unless `scopes.keepCasing` is on.

**Whether to write the namespace depends on the API:**

- Template APIs (`t()`, pipe, attribute): always write it, as in `t('todos.title')`, or set `prefix: 'todos'`. Global keys work next to it.
- `translateSignal()` / `translateObjectSignal()`: don't. They pick up the provided scope, the last one when there are several, and prefix the key themselves, so `translateSignal('title')` reads `todos.title` and `translateSignal('todos.title')` is a missing key. Pass a scope name as the third argument to choose another scope: `translateSignal('title', {}, 'shared')`. If the project runs `transloco extract`, pass it for the provided scope too, because the extractor doesn't see the provided one (**transloco-keys-manager**).
- `selectTranslate()`: ignores the provided scope. Pass it, as in `selectTranslate('title', {}, 'todos')`, and leave the namespace out.

So a **global** key read with `translateSignal()` in a component under a scope gets prefixed as well and isn't found. Read it in the template or with `selectTranslate(key)`. `scopes.autoPrefixKeys: false` (8.2+) turns prefixing off, but for the whole app.

## Inline loaders

Use one when the translations should be bundled as lazy chunks instead of fetched over HTTP, for example in a library:

```typescript
import { InlineLoader, provideTranslocoScope } from '@jsverse/transloco';

const loader: InlineLoader = {
  en: () => import('./i18n/en.json'),
  es: () => import('./i18n/es.json'),
};

// in the providers of the route or the component
provideTranslocoScope({ scope: 'todos', loader });
```

Cover every language the app can activate: a language without an entry throws when it's needed.

## Several languages at once

Set a language for part of the page with `provideTranslocoLang('es')` in a component's providers, or `*transloco="let t; lang: 'es'"` in a template.

- That is only the **initial** language. With `reRenderOnLangChange: true`, the view follows the active language after the next change. Append `|static` (`'es|static'`) to keep it fixed.
- `provideTranslocoLang()` affects only the directives and the pipe. Pass the language to `translateSignal()` and `selectTranslate()` yourself.

Details: [Multiple Languages Simultaneously](https://jsverse.gitbook.io/transloco/additional-functionality/multiple-languages-simultaneously).

## Loading templates

To show something while a file loads, use `*transloco="let t; loadingTpl: loading"` with an `<ng-template #loading>`, or `provideTranslocoLoadingTpl(...)` with an HTML string or a component, in a component's providers or at the root. Details: [Loading Template](https://jsverse.gitbook.io/transloco/additional-functionality/loading-template).

## Extension points

| Need | Implement | Register with |
| --- | --- | --- |
| Fetch the files differently | `TranslocoLoader` | `provideTransloco({ loader })` |
| Change translations before they're stored | `TranslocoInterceptor` | `provideTranslocoInterceptor()` |
| Report missing keys, or show something else for them | `TranslocoMissingHandler` | `provideTranslocoMissingHandler()` |
| Pick the next language when a file fails to load | `TranslocoFallbackStrategy` | `provideTranslocoFallbackStrategy()` |
| Another interpolation syntax | `TranslocoTranspiler` | `provideTranslocoTranspiler()` |

- Register these **after** `provideTransloco()`. It registers the defaults under the same tokens, and the last provider wins.
- The default missing handler returns the key. A custom handler's return value is what gets rendered, so return the key unless you mean to hide it.
- The loader receives `'<scope>/<lang>'` for a scoped file, so building the URL from its first argument covers scopes too.

Details: [Hack the Library](https://jsverse.gitbook.io/transloco/advanced-features/hack-the-library), [The Transpiler](https://jsverse.gitbook.io/transloco/advanced-features/the-transpiler).

### Functional transpiler

`provideTranslocoTranspiler(FunctionalTranspiler)` adds `[[ fnName(arg1, arg2) ]]` to translations, on top of `{{param}}`. Each function is a class implementing `TranslocoTranspilerFunction`, provided at the root under its name: `{ provide: 'fnName', useClass: MyFunction }`.

A literal comma inside an argument is escaped with a backslash, which has to be doubled in JSON: `"[[ fnName(one\\, two, three) ]]"`. A single `\,` is invalid JSON.

Don't write a transpiler or a function for plurals or gender. Use ICU messages: the messageformat reference of **transloco-plugins**.
