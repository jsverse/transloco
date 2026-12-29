# Template, Service & Signal APIs

Full reference: [Translation in the Template](https://jsverse.gitbook.io/transloco/core-concepts/translation-in-the-template), [Translation API](https://jsverse.gitbook.io/transloco/core-concepts/translation-api), [Language API](https://jsverse.gitbook.io/transloco/core-concepts/language-api), [Signals](https://jsverse.gitbook.io/transloco/core-concepts/signals).

## Template

Import `TranslocoDirective` or `TranslocoPipe` in a standalone component, or `TranslocoModule` in an NgModule.

```html
<!-- Structural directive: the default -->
<ng-container *transloco="let t">
  <h1>{{ t('home.title') }}</h1>
  <p>{{ t('home.greeting', { name: userName }) }}</p>
  <app-card [title]="t('home.card')" />
</ng-container>

<!-- prefix (7.1+): t('title') reads dashboard.title -->
<ng-container *transloco="let t; prefix: 'dashboard'">
  <h1>{{ t('title') }}</h1>
</ng-container>

<!-- Pipe: one-off bindings -->
<img [alt]="'home.logo' | transloco" />
<span>{{ 'home.greeting' | transloco: { name: userName } }}</span>

<!-- Attribute directive: static text -->
<span transloco="home.greeting" [translocoParams]="{ name: userName }"></span>
```

- The structural directive also takes `scope`, `lang` and `loadingTpl`: see [scopes-and-loaders.md](scopes-and-loaders.md).
- The directives and the pipe follow a language change only with `reRenderOnLangChange: true`.
- The attribute directive replaces the text of its element, so don't put child elements inside it.

## Signals

```typescript
import { computed, inject, signal } from '@angular/core';
import { translateSignal, TranslocoService } from '@jsverse/transloco';

export class HomeComponent {
  private transloco = inject(TranslocoService);

  name = signal('Ada');
  greeting = translateSignal('home.greeting', { name: this.name });
  isHebrew = computed(() => this.transloco.activeLang() === 'he');
}
```

- `translateSignal()` and `translateObjectSignal()` are 7.6+, `activeLang` is 8.3+.
- Call them in an injection context (field initializer or constructor) or pass an `injector` as the fourth argument. Without one, calling them in a method or a `computed()` throws.
- Keys and params can be signals. Pass the signal itself, not its value, or the result won't update.
- Until the file is loaded, `translateSignal()` returns `''` and `translateObjectSignal()` returns `{}`.
- Under a `provideTranslocoScope()` they prefix the key with that scope, unlike the template APIs: see [scopes-and-loaders.md](scopes-and-loaders.md).

## Service gotchas

- `translate()` returns the key when nothing is loaded yet. Use `selectTranslate()` or `translateSignal()` for anything rendered on init.
- `selectTranslate(key, params, 'es')` is pinned to that language. Leave the third argument out to follow the active one.
- `getTranslation()` without an argument returns a `Map` of every loaded language. Pass a language to get one language's keys (flattened, such as `'home.title'`).
- `langChanges$` emits the current language on subscribe, and emits **the same language again** after `setTranslation()` / `setTranslationKey()`. Add `distinctUntilChanged()` when only real switches matter.
- `events$` emits `translationLoadSuccess`, `translationLoadFailure` and `langChanged`. The load events don't fire for a file that is already cached. `langChanged` fires on every `setActiveLang()`, and after `setTranslation()` / `setTranslationKey()` unless you pass `emitChange: false`.
- `setFallbackLangForMissingTranslation()` does nothing unless `missingHandler.useFallbackTranslation` is `true`, and uses only the first language of an array.
- `setActiveLang()` doesn't load anything by itself; the consumers on the page do, so a synchronous `translate()` right after it returns keys. When you need that, subscribe to `load(lang)` and call `setActiveLang(lang)` once it has emitted.
- `setTranslation()` / `setTranslationKey()` are for runtime overrides, not for supplying the app's translations. Write a loader for that.

## Route titles (9+)

`provideTranslocoTitleStrategy()` from `@jsverse/transloco/router` translates the `title` of each route and updates it when the language changes. Add it to the root providers and use a translation key as the route's `title`. For a scoped key, include the scope's namespace (`title: 'admin.title'`). The strategy doesn't load scopes: the title is set once the page has loaded that scope.

## Key referencing

A translation can reuse another one: `"greet": "{{hello}} have a good day!"`. Inside a scope file, the referenced key needs the scope's namespace (`{{admin.home}}`). A param with the same name wins over the key, and circular references never resolve. Details: [Key Referencing](https://jsverse.gitbook.io/transloco/additional-functionality/key-referencing).
